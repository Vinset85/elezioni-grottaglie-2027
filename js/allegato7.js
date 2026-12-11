(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const form = $("#form-allegato7");
  const statusEl = $("#formStatus");
  const precompila = $("#precompilaDati");
  const anagrafica = $("#anagraficaFields");
  const includiDelega = $("#includiDelega");
  const logoInput = $("#logoFile");
  const logoPreview = $("#logoPreview");
  const logoPreviewImg = $("#logoPreviewImg");
  const logoDropText = $("#logoDropText");
  const btnRimuoviLogo = $("#btn-rimuovi-logo");
  const btnPdf = $("#btn-genera-pdf");
  const btnPdfHero = $("#btn-scarica-hero");
  const previewScaler = $("#previewScaler");
  const pdfCapture = $("#pdfCapture");
  const parteFacoltativa = $("#parteFacoltativaBlock");

  let logoDataUrl = "";

  function setStatus(message, type = "") {
    statusEl.textContent = message;
    statusEl.classList.remove("is-error", "is-ok");
    if (type) statusEl.classList.add(type);
  }

  function formatDateIt(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    if (!y || !m || !d) return "";
    return `${d}/${m}/${y}`;
  }

  function blank(value) {
    return String(value || "").trim();
  }

  function fullName(d) {
    const parts = [d.cognome, d.nome].filter(Boolean);
    let name = parts.join(" ");
    if (d.cognomeConiuge) name = `${name} in ${d.cognomeConiuge}`.trim();
    return name;
  }

  function readForm() {
    const data = new FormData(form);
    const nomeLista = blank(data.get("nomeLista"));
    return {
      nomeLista,
      nConsiglieri: blank(data.get("nConsiglieri")) || "16",
      dataElezione: blank(data.get("dataElezione")),
      precompila: precompila.checked,
      cognome: blank(data.get("cognome")),
      nome: blank(data.get("nome")),
      cognomeConiuge: blank(data.get("cognomeConiuge")),
      natoA: blank(data.get("natoA")),
      dataNascita: formatDateIt(data.get("dataNascita")),
      altroComune: blank(data.get("altroComune")),
      domicilio: blank(data.get("domicilio")),
      tipoDocumento: blank(data.get("tipoDocumento")),
      nDocumento: blank(data.get("nDocumento")),
      dataFirma: formatDateIt(data.get("dataFirma")),
      includiDelega: precompila.checked ? includiDelega.checked : true,
      delegato: blank(data.get("delegato")) || nomeLista,
      logo: logoDataUrl,
    };
  }

  function setFill(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "";
  }

  function applyLogo(data) {
    ["mLogo1", "mLogo2"].forEach((id) => {
      const img = document.getElementById(id);
      if (!img) return;
      if (data.logo) {
        img.src = data.logo;
        img.hidden = false;
      } else {
        img.removeAttribute("src");
        img.hidden = true;
      }
    });
  }

  function updatePreview() {
    const d = readForm();
    const use = d.precompila;
    const anag = use ? fullName(d) : "";

    setFill("mNomeLista1", d.nomeLista);
    setFill("mNomeLista2", d.nomeLista || "________________");
    setFill("mNConsiglieri", d.nConsiglieri);
    setFill("mDataElezione", d.dataElezione);
    setFill("mAnagrafica", anag);
    setFill("mNatoA", use ? d.natoA : "");
    setFill("mDataNascita", use ? d.dataNascita : "");
    setFill("mAltroComune", use ? d.altroComune : "");
    setFill("mDataFirma1", use ? d.dataFirma : "");
    setFill("mDataFirma2", use ? d.dataFirma : "");
    setFill("mDataFirma3", use ? d.dataFirma : "");
    setFill("mAuthNome", anag);
    setFill("mAuthNatoA", use ? d.natoA : "");
    setFill("mAuthDataNascita", use ? d.dataNascita : "");
    setFill("mAuthDomicilio", use ? d.domicilio : "");
    setFill("mAuthDoc", use ? d.tipoDocumento : "");
    setFill("mAuthDocN", use ? d.nDocumento : "");
    setFill("mDelegaNome", anag);
    setFill("mDelegato", use ? d.delegato : d.nomeLista);

    const showDelega = !d.precompila || d.includiDelega;
    parteFacoltativa.hidden = !showDelega;

    applyLogo(d);

    const canDownload = Boolean(d.nomeLista);
    btnPdf.disabled = !canDownload;
    btnPdfHero.disabled = !canDownload;
  }

  function scalePreview() {
    const page = $(".a4-page.is-visible", previewScaler);
    if (!page) return;
    const stage = $(".preview-stage");
    const available = stage.clientWidth - 16;
    const pageWidth = page.offsetWidth || 794;
    const scale = Math.min(1, available / pageWidth);
    previewScaler.style.transform = `scale(${scale})`;
    stage.style.minHeight = `${page.offsetHeight * scale + 24}px`;
  }

  function clearLogo() {
    logoDataUrl = "";
    logoInput.value = "";
    logoPreview.hidden = true;
    logoPreviewImg.removeAttribute("src");
    logoDropText.textContent = "Carica immagine (PNG, JPG, WEBP, SVG)";
    btnRimuoviLogo.hidden = true;
    updatePreview();
  }

  function loadLogoFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus("Carica un file immagine valido.", "is-error");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setStatus("Il logo deve pesare al massimo 4 MB.", "is-error");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      logoDataUrl = String(reader.result || "");
      logoPreviewImg.src = logoDataUrl;
      logoPreview.hidden = false;
      logoDropText.textContent = file.name;
      btnRimuoviLogo.hidden = false;
      setStatus("Logo caricato.", "is-ok");
      updatePreview();
    };
    reader.onerror = () => setStatus("Impossibile leggere il file logo.", "is-error");
    reader.readAsDataURL(file);
  }

  async function waitForImages(root) {
    const images = $$("img", root).filter((img) => img.src && !img.hidden);
    await Promise.all(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            })
      )
    );
  }

  async function generatePdf() {
    const d = readForm();
    if (!d.nomeLista) {
      setStatus("Inserisci il nome della lista / contrassegno (obbligatorio).", "is-error");
      $("#nomeLista").focus();
      return;
    }

    if (!window.jspdf || !window.html2canvas) {
      setStatus("Librerie PDF non disponibili. Ricarica la pagina.", "is-error");
      return;
    }

    btnPdf.disabled = true;
    btnPdfHero.disabled = true;
    setStatus("Generazione PDF in corso…");

    const source = $("#moduloRoot");
    pdfCapture.innerHTML = "";
    const clone = source.cloneNode(true);
    $$(".a4-page", clone).forEach((page) => {
      page.classList.add("is-visible");
      page.style.display = "block";
    });
    pdfCapture.appendChild(clone);
    await waitForImages(pdfCapture);

    try {
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
      });

      const pages = $$(".a4-page", clone);
      for (let i = 0; i < pages.length; i += 1) {
        const canvas = await window.html2canvas(pages[i], {
          scale: 2,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
          windowWidth: pages[i].scrollWidth,
          windowHeight: pages[i].scrollHeight,
        });
        const img = canvas.toDataURL("image/jpeg", 0.92);
        if (i > 0) pdf.addPage();
        pdf.addImage(img, "JPEG", 0, 0, 210, 297, undefined, "FAST");
      }

      const safeName = d.nomeLista
        .toLowerCase()
        .replace(/[^a-z0-9àèéìòù]+/gi, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48);
      const filename = `allegato-7-${safeName || "lista"}.pdf`;
      pdf.save(filename);
      setStatus(`PDF scaricato: ${filename}`, "is-ok");
    } catch (err) {
      console.error(err);
      setStatus("Errore durante la generazione del PDF. Riprova.", "is-error");
    } finally {
      pdfCapture.innerHTML = "";
      updatePreview();
    }
  }

  form.addEventListener("input", updatePreview);
  form.addEventListener("change", updatePreview);

  precompila.addEventListener("change", () => {
    anagrafica.hidden = !precompila.checked;
    if (precompila.checked && !$("#dataFirma").value) {
      $("#dataFirma").value = new Date().toISOString().slice(0, 10);
    }
    if (precompila.checked && !$("#delegato").value) {
      $("#delegato").value = $("#nomeLista").value;
    }
    updatePreview();
  });

  logoInput.addEventListener("change", () => {
    loadLogoFile(logoInput.files && logoInput.files[0]);
  });

  const drop = $(".logo-drop");
  ["dragenter", "dragover"].forEach((evt) => {
    drop.addEventListener(evt, (e) => {
      e.preventDefault();
      drop.classList.add("is-dragover");
    });
  });
  ["dragleave", "drop"].forEach((evt) => {
    drop.addEventListener(evt, (e) => {
      e.preventDefault();
      drop.classList.remove("is-dragover");
    });
  });
  drop.addEventListener("drop", (e) => {
    loadLogoFile(e.dataTransfer.files && e.dataTransfer.files[0]);
  });

  btnRimuoviLogo.addEventListener("click", clearLogo);
  btnPdf.addEventListener("click", generatePdf);
  btnPdfHero.addEventListener("click", generatePdf);

  form.addEventListener("reset", () => {
    setTimeout(() => {
      anagrafica.hidden = true;
      $("#nConsiglieri").value = "16";
      includiDelega.checked = true;
      clearLogo();
      setStatus("");
      updatePreview();
    }, 0);
  });

  $$(".page-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const page = tab.dataset.page;
      $$(".page-tab").forEach((t) => {
        t.classList.toggle("is-active", t === tab);
        t.setAttribute("aria-selected", t === tab ? "true" : "false");
      });
      $$(".preview-scaler .a4-page").forEach((p) => {
        p.classList.toggle("is-visible", p.dataset.page === page);
      });
      scalePreview();
    });
  });

  window.addEventListener("resize", scalePreview);
  updatePreview();
  scalePreview();
})();
