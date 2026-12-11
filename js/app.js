(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const form = $("#form-adesione");
  const statusEl = $("#formStatus");
  const precompila = $("#precompilaDati");
  const anagrafica = $("#anagraficaFields");
  const logoInput = $("#logoFile");
  const logoPreview = $("#logoPreview");
  const logoPreviewImg = $("#logoPreviewImg");
  const logoDropText = $("#logoDropText");
  const btnRimuoviLogo = $("#btn-rimuovi-logo");
  const btnPdf = $("#btn-genera-pdf");
  const btnPdfHero = $("#btn-scarica-hero");
  const statoUe = $("#statoUe");
  const previewScaler = $("#previewScaler");
  const pdfCapture = $("#pdfCapture");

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
    return `${d} / ${m} / ${y}`;
  }

  function blankLine(value) {
    return (value || "").trim();
  }

  function readForm() {
    const data = new FormData(form);
    const cittadinanza = data.get("cittadinanza") || "italiana";
    return {
      nomeLista: blankLine(data.get("nomeLista")),
      candidatoSindaco: blankLine(data.get("candidatoSindaco")),
      precompila: precompila.checked,
      cognome: blankLine(data.get("cognome")),
      nome: blankLine(data.get("nome")),
      natoA: blankLine(data.get("natoA")),
      provNascita: blankLine(data.get("provNascita")).toUpperCase(),
      dataNascita: formatDateIt(data.get("dataNascita")),
      codiceFiscale: blankLine(data.get("codiceFiscale")).toUpperCase(),
      cittadinanza,
      statoUe: blankLine(data.get("statoUe")),
      comuneResidenza: blankLine(data.get("comuneResidenza")),
      provResidenza: blankLine(data.get("provResidenza")).toUpperCase(),
      cap: blankLine(data.get("cap")),
      indirizzo: blankLine(data.get("indirizzo")),
      civico: blankLine(data.get("civico")),
      domicilio: blankLine(data.get("domicilio")),
      telefono: blankLine(data.get("telefono")),
      email: blankLine(data.get("email")),
      comuneListe: blankLine(data.get("comuneListe")),
      provListe: blankLine(data.get("provListe")).toUpperCase(),
      dataFirma: formatDateIt(data.get("dataFirma")),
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
    const useAnag = d.precompila;

    setFill("mNomeLista1", d.nomeLista);
    setFill("mNomeLista2", d.nomeLista || "______________________________");
    setFill("mSindaco", d.candidatoSindaco);

    setFill("mCognome", useAnag ? d.cognome : "");
    setFill("mNome", useAnag ? d.nome : "");
    setFill("mNatoA", useAnag ? d.natoA : "");
    setFill("mProvNascita", useAnag ? d.provNascita : "");
    setFill("mDataNascita", useAnag ? d.dataNascita : "");
    setFill("mCF", useAnag ? d.codiceFiscale : "");
    setFill("mStatoUe", useAnag && d.cittadinanza === "ue" ? d.statoUe : "");
    setFill("mComuneRes", useAnag ? d.comuneResidenza : "");
    setFill("mProvRes", useAnag ? d.provResidenza : "");
    setFill("mCap", useAnag ? d.cap : "");
    setFill("mIndirizzo", useAnag ? d.indirizzo : "");
    setFill("mCivico", useAnag ? d.civico : "");
    setFill("mDomicilio", useAnag ? d.domicilio : "");
    setFill("mTelefono", useAnag ? d.telefono : "");
    setFill("mEmail", useAnag ? d.email : "");
    setFill("mComuneListe", useAnag ? d.comuneListe : "");
    setFill("mProvListe", useAnag ? d.provListe : "");
    setFill("mDataFirma1", useAnag ? d.dataFirma : "");
    setFill("mDataFirma2", useAnag ? d.dataFirma : "");

    const markIt = useAnag && d.cittadinanza === "italiana";
    const markUe = useAnag && d.cittadinanza === "ue";
    $("#mCitIt").textContent = markIt ? "☑" : "☐";
    $("#mCitUe").textContent = markUe ? "☑" : "☐";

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

  function syncCittadinanzaUi() {
    const value = form.elements.cittadinanza.value;
    const showUe = value === "ue";
    statoUe.hidden = !showUe;
    if (!showUe) statoUe.value = "";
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
      images.map(
        (img) =>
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
      setStatus("Inserisci il nome della lista (campo obbligatorio).", "is-error");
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
    clone.id = "moduloRootClone";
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
      const filename = `modulo-preadesione-${safeName || "lista"}.pdf`;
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

  // Events
  form.addEventListener("input", updatePreview);
  form.addEventListener("change", updatePreview);

  precompila.addEventListener("change", () => {
    anagrafica.hidden = !precompila.checked;
    updatePreview();
  });

  $$('input[name="cittadinanza"]').forEach((el) => {
    el.addEventListener("change", () => {
      syncCittadinanzaUi();
      updatePreview();
    });
  });

  logoInput.addEventListener("change", () => {
    const file = logoInput.files && logoInput.files[0];
    loadLogoFile(file);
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
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    loadLogoFile(file);
  });

  btnRimuoviLogo.addEventListener("click", clearLogo);

  btnPdf.addEventListener("click", generatePdf);
  btnPdfHero.addEventListener("click", generatePdf);

  form.addEventListener("reset", () => {
    setTimeout(() => {
      anagrafica.hidden = true;
      syncCittadinanzaUi();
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

  // Default firma date = today when anagrafica opens first time
  precompila.addEventListener("change", () => {
    if (precompila.checked && !$("#dataFirma").value) {
      const today = new Date();
      const iso = today.toISOString().slice(0, 10);
      $("#dataFirma").value = iso;
      updatePreview();
    }
  });

  updatePreview();
  scalePreview();
})();
