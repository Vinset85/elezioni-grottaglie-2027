(() => {
  "use strict";

  const STORAGE_KEY = "allegato9-grottaglie-bozza-v3";
  const LEGACY_STORAGE_KEYS = [
    "allegato9-grottaglie-bozza-v1",
    "allegato7-grottaglie-bozza-v2",
    "allegato7-grottaglie-bozza-v1",
  ];
  const GROTTAGLIE_CONSIGLIERI = 24;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const form = $("#form-allegato9");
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
  const btnSalva = $("#btn-salva-bozza");
  const previewScaler = $("#previewScaler");
  const pdfCapture = $("#pdfCapture");
  const parteFacoltativa = $("#parteFacoltativaBlock");
  const checklistEl = $("#fieldChecklist");

  let logoDataUrl = "";
  let logoFileName = "";
  let delegatoTouched = false;
  let saveTimer = null;

  function setStatus(message, type = "") {
    statusEl.textContent = message;
    statusEl.classList.remove("is-error", "is-ok", "is-warn");
    if (type) statusEl.classList.add(type);
  }

  function formatDateIt(iso) {
    if (!iso) return "";
    const [y, m, d] = String(iso).split("-");
    if (!y || !m || !d) return "";
    return `${d}/${m}/${y}`;
  }

  function blank(value) {
    return String(value || "").trim();
  }

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function parseIsoDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
  }

  function ageOn(dateIso, onDate = new Date()) {
    const birth = parseIsoDate(dateIso);
    if (!birth) return null;
    let age = onDate.getFullYear() - birth.getFullYear();
    const m = onDate.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && onDate.getDate() < birth.getDate())) age -= 1;
    return age;
  }

  function fullName(d) {
    // Nota (1) Allegato 9: nome, cognome; eventuali cognome del marito
    const parts = [d.nome, d.cognome].filter(Boolean);
    let name = parts.join(" ");
    if (d.cognomeConiuge) name = `${name} coniugata/vedova ${d.cognomeConiuge}`.trim();
    return name;
  }

  function sanitizeFilenamePart(value, maxLen = 80) {
    return blank(value)
      .replace(/[\/\\:\*\?"<>\|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLen);
  }

  function buildPdfFilename(d) {
    const lista = sanitizeFilenamePart(d.nomeLista) || "Lista";
    const candidato = sanitizeFilenamePart([d.cognome, d.nome].filter(Boolean).join(" "));
    const base = candidato
      ? `Allegato 9 - ${lista} - ${candidato}`
      : `Allegato 9 - ${lista}`;
    return `${base}.pdf`;
  }

  function setFieldState(id, state, message = "") {
    const input = document.getElementById(id);
    const msg = document.querySelector(`[data-error-for="${id}"]`);
    if (!input) return;
    input.classList.remove("is-invalid", "is-warn", "is-valid");
    input.removeAttribute("aria-invalid");
    if (state === "error") {
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
    } else if (state === "warn") {
      input.classList.add("is-warn");
    } else if (state === "ok") {
      input.classList.add("is-valid");
    }
    if (msg) {
      msg.textContent = message || "";
      msg.classList.toggle("is-error", state === "error" && Boolean(message));
      msg.classList.toggle("is-warn", state === "warn" && Boolean(message));
    }
  }

  function clearFieldStates() {
    $$(".field input, .field select, .field textarea").forEach((el) => {
      el.classList.remove("is-invalid", "is-warn", "is-valid");
      el.removeAttribute("aria-invalid");
    });
    $$(".field-msg").forEach((el) => {
      el.textContent = "";
      el.classList.remove("is-error", "is-warn");
    });
  }

  function readForm() {
    const data = new FormData(form);
    const nomeLista = blank(data.get("nomeLista"));
    const descrizioneContrassegno = blank(data.get("descrizioneContrassegno"));
    const tipoDoc = blank(data.get("tipoDocumento"));
    const tipoDocAltro = blank(data.get("tipoDocumentoAltro"));
    // Sempre 24: valore di legge per Grottaglie (pop. legale 30.869)
    if ($("#nConsiglieri")) $("#nConsiglieri").value = String(GROTTAGLIE_CONSIGLIERI);
    return {
      nomeLista,
      descrizioneContrassegno,
      nConsiglieri: String(GROTTAGLIE_CONSIGLIERI),
      dataElezioneIso: blank(data.get("dataElezione")),
      dataElezione: formatDateIt(data.get("dataElezione")),
      precompila: precompila.checked,
      cognome: blank(data.get("cognome")),
      nome: blank(data.get("nome")),
      cognomeConiuge: blank(data.get("cognomeConiuge")),
      natoA: blank(data.get("natoA")),
      dataNascitaIso: blank(data.get("dataNascita")),
      dataNascita: formatDateIt(data.get("dataNascita")),
      altroComune: blank(data.get("altroComune")),
      domicilio: blank(data.get("domicilio")),
      tipoDocumento: tipoDoc === "Altro" ? tipoDocAltro || "Altro" : tipoDoc,
      tipoDocumentoSelect: tipoDoc,
      tipoDocumentoAltro: tipoDocAltro,
      nDocumento: blank(data.get("nDocumento")).toUpperCase(),
      dataFirmaIso: blank(data.get("dataFirma")),
      dataFirma: formatDateIt(data.get("dataFirma")),
      includiDelega: precompila.checked ? includiDelega.checked : true,
      delegato: blank(data.get("delegato")) || nomeLista,
      logo: logoDataUrl,
      logoFileName,
    };
  }

  function validate(d, { forPdf = false } = {}) {
    const errors = [];
    const warnings = [];
    clearFieldStates();

    const started = Boolean(
      d.nomeLista ||
        d.descrizioneContrassegno ||
        d.precompila ||
        d.logo ||
        d.dataElezioneIso
    );

    if (!d.nomeLista) {
      if (forPdf || started) errors.push({ id: "nomeLista", message: "Il nome lista è obbligatorio." });
    } else if (d.nomeLista.length < 3) {
      errors.push({ id: "nomeLista", message: "Indica almeno 3 caratteri." });
    } else {
      setFieldState("nomeLista", "ok");
    }

    if (!d.descrizioneContrassegno) {
      if (forPdf || started) {
        errors.push({ id: "descrizioneContrassegno", message: "La descrizione del contrassegno è obbligatoria." });
      }
    } else if (d.descrizioneContrassegno.length < 5) {
      errors.push({ id: "descrizioneContrassegno", message: "Descrivi il contrassegno con almeno 5 caratteri." });
    } else {
      setFieldState("descrizioneContrassegno", "ok");
    }

    const n = Number(d.nConsiglieri);
    if (!d.nConsiglieri || !Number.isInteger(n) || n < 1 || n > 60) {
      errors.push({ id: "nConsiglieri", message: "Inserisci un numero intero tra 1 e 60." });
    } else if (n !== GROTTAGLIE_CONSIGLIERI) {
      errors.push({
        id: "nConsiglieri",
        message: `Per Grottaglie devono essere ${GROTTAGLIE_CONSIGLIERI} consiglieri (popolazione legale > 30.000).`,
      });
      // ripristina valore corretto
      $("#nConsiglieri").value = String(GROTTAGLIE_CONSIGLIERI);
    } else {
      setFieldState("nConsiglieri", "ok");
    }

    if (d.dataElezioneIso) {
      const election = parseIsoDate(d.dataElezioneIso);
      if (!election) {
        errors.push({ id: "dataElezione", message: "Data elezione non valida." });
      } else {
        setFieldState("dataElezione", "ok");
      }
    }

    if (d.precompila) {
      if (!d.cognome) errors.push({ id: "cognome", message: "Obbligatorio in modalità precompilata." });
      else setFieldState("cognome", "ok");

      if (!d.nome) errors.push({ id: "nome", message: "Obbligatorio in modalità precompilata." });
      else setFieldState("nome", "ok");

      if (!d.natoA) errors.push({ id: "natoA", message: "Obbligatorio in modalità precompilata." });
      else setFieldState("natoA", "ok");

      if (!d.dataNascitaIso) {
        errors.push({ id: "dataNascita", message: "Obbligatoria in modalità precompilata." });
      } else {
        const birth = parseIsoDate(d.dataNascitaIso);
        if (!birth) {
          errors.push({ id: "dataNascita", message: "Data non valida." });
        } else if (birth > new Date()) {
          errors.push({ id: "dataNascita", message: "La data di nascita non può essere futura." });
        } else {
          const age = ageOn(d.dataNascitaIso);
          if (age !== null && age < 18) {
            warnings.push({
              id: "dataNascita",
              message: "Età inferiore a 18 anni alla data odierna: verificare il requisito di elettorato passivo.",
            });
          } else {
            setFieldState("dataNascita", "ok");
          }
        }
      }

      if (d.dataFirmaIso) {
        const firma = parseIsoDate(d.dataFirmaIso);
        if (!firma) {
          errors.push({ id: "dataFirma", message: "Data firma non valida." });
        } else {
          const diffDays = (firma - new Date(todayIso())) / 86400000;
          if (diffDays > 30) {
            warnings.push({ id: "dataFirma", message: "Data firma molto nel futuro: verificare." });
          } else {
            setFieldState("dataFirma", "ok");
          }
        }
      } else {
        warnings.push({ id: "dataFirma", message: "Consigliata per precompilare luogo e data." });
      }

      if (d.tipoDocumentoSelect === "Altro" && !d.tipoDocumentoAltro) {
        errors.push({ id: "tipoDocumentoAltro", message: "Specifica il tipo di documento." });
      }

      if (d.nDocumento && !/^[A-Z0-9/.\- ]{5,}$/i.test(d.nDocumento)) {
        warnings.push({ id: "nDocumento", message: "Formato documento insolito: verifica il numero." });
      } else if (d.nDocumento) {
        setFieldState("nDocumento", "ok");
      }

      if (d.domicilio && d.domicilio.length < 8) {
        warnings.push({ id: "domicilio", message: "Domicilio molto breve: includi via, n. e comune." });
      } else if (d.domicilio) {
        setFieldState("domicilio", "ok");
      } else {
        warnings.push({ id: "domicilio", message: "Utile per la sezione autenticazione della firma." });
      }

      if (d.includiDelega && !d.delegato) {
        errors.push({ id: "delegato", message: "Indica il soggetto delegato al ritiro del casellario." });
      } else if (d.includiDelega) {
        setFieldState("delegato", "ok");
      }

      if ((d.tipoDocumentoSelect && d.tipoDocumentoSelect !== "") && !d.nDocumento) {
        warnings.push({ id: "nDocumento", message: "Hai indicato il tipo documento ma non il numero." });
      }
      if (d.nDocumento && !d.tipoDocumentoSelect) {
        warnings.push({ id: "tipoDocumento", message: "Hai indicato il numero ma non il tipo documento." });
      }
    }

    errors.forEach((e) => setFieldState(e.id, "error", e.message));
    warnings.forEach((w) => {
      const input = document.getElementById(w.id);
      if (input && input.classList.contains("is-invalid")) return;
      setFieldState(w.id, "warn", w.message);
    });

    if (checklistEl) {
      const items = [];
      items.push(d.nomeLista ? "✓ Nome lista" : "○ Nome lista (obbligatorio)");
      items.push(d.descrizioneContrassegno ? "✓ Descrizione contrassegno" : "○ Descrizione contrassegno (obbligatoria)");
      items.push(d.logo ? "✓ Logo in alto a destra" : "○ Logo (facoltativo)");
      if (d.precompila) {
        items.push(d.cognome && d.nome ? "✓ Anagrafica candidato" : "○ Anagrafica candidato");
        items.push(d.natoA && d.dataNascitaIso ? "✓ Luogo e data di nascita" : "○ Luogo e data di nascita");
        items.push(d.includiDelega ? "✓ Delega casellario inclusa" : "○ Delega casellario esclusa");
      } else {
        items.push("○ Prefill anagrafica disattivo (campi in bianco)");
      }
      checklistEl.innerHTML = items.map((t) => `<li>${t}</li>`).join("");
    }

    if (forPdf && errors.length) {
      return { ok: false, errors, warnings };
    }
    return { ok: errors.length === 0, errors, warnings };
  }

  function setFill(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value || "";
  }

  function applyLogo(data) {
    [
      ["mLogo1", "mLogoWrap1"],
      ["mLogo2", "mLogoWrap2"],
    ].forEach(([imgId, wrapId]) => {
      const img = document.getElementById(imgId);
      const wrap = document.getElementById(wrapId);
      if (!img) return;
      if (data.logo) {
        img.removeAttribute("hidden");
        img.hidden = false;
        img.style.display = "block";
        img.alt = "Contrassegno elettorale";
        if (img.src !== data.logo) img.src = data.logo;
        if (wrap) wrap.classList.add("has-logo");
      } else {
        img.removeAttribute("src");
        img.alt = "";
        img.hidden = true;
        img.style.display = "";
        if (wrap) wrap.classList.remove("has-logo");
      }
    });
  }

  function syncDelegatoFromLista() {
    if (delegatoTouched) return;
    const lista = blank($("#nomeLista").value);
    const delegato = $("#delegato");
    if (delegato) delegato.value = lista;
  }

  function syncDocAltroVisibility() {
    const wrap = $("#tipoDocumentoAltroWrap");
    const select = $("#tipoDocumento");
    if (!wrap || !select) return;
    const show = select.value === "Altro";
    wrap.hidden = !show;
    if (!show) $("#tipoDocumentoAltro").value = "";
  }

  function updatePreview() {
    const d = readForm();
    const use = d.precompila;
    const anag = use ? fullName(d) : "";
    const result = validate(d);

    setFill("mNomeLista1", d.nomeLista);
    setFill("mNomeLista2", d.nomeLista || "________________");
    setFill("mDescrizione1", d.descrizioneContrassegno);
    setFill("mNConsiglieri", d.nConsiglieri || String(GROTTAGLIE_CONSIGLIERI));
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

    // PDF: nome lista + descrizione contrassegno obbligatori; in prefill anche anagrafica
    const pdfOk = Boolean(d.nomeLista && d.descrizioneContrassegno) && (!d.precompila || result.ok);
    btnPdf.disabled = !pdfOk;
    btnPdfHero.disabled = !pdfOk;

    if (!statusEl.textContent.startsWith("PDF scaricato") && !statusEl.textContent.startsWith("Bozza salvata") && !statusEl.textContent.startsWith("Logo")) {
      if (result.errors.length) {
        setStatus(result.errors[0].message, "is-error");
      } else if (result.warnings.length) {
        setStatus(result.warnings[0].message, "is-warn");
      } else if (d.nomeLista && d.descrizioneContrassegno) {
        setStatus("Campi in ordine. Puoi scaricare il PDF.", "is-ok");
      } else {
        setStatus("");
      }
    }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 450);
  }

  function saveDraft(manual = false) {
    const d = readForm();
    const payload = {
      savedAt: new Date().toISOString(),
      nomeLista: d.nomeLista,
      descrizioneContrassegno: d.descrizioneContrassegno,
      nConsiglieri: d.nConsiglieri,
      dataElezione: d.dataElezioneIso,
      precompila: d.precompila,
      cognome: d.cognome,
      nome: d.nome,
      cognomeConiuge: d.cognomeConiuge,
      natoA: d.natoA,
      dataNascita: d.dataNascitaIso,
      altroComune: d.altroComune,
      domicilio: d.domicilio,
      tipoDocumento: d.tipoDocumentoSelect,
      tipoDocumentoAltro: d.tipoDocumentoAltro,
      nDocumento: d.nDocumento,
      dataFirma: d.dataFirmaIso,
      includiDelega: includiDelega.checked,
      delegato: blank($("#delegato").value),
      delegatoTouched,
      logoDataUrl,
      logoFileName,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      if (manual) setStatus("Bozza salvata su questo dispositivo.", "is-ok");
    } catch (err) {
      if (manual) setStatus("Impossibile salvare la bozza (storage pieno o bloccato).", "is-error");
    }
  }

  function restoreDraft() {
    let raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const key of LEGACY_STORAGE_KEYS) {
          raw = localStorage.getItem(key);
          if (raw) break;
        }
      }
    } catch {
      return;
    }
    if (!raw) return;
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }

    const assign = (id, value) => {
      const el = document.getElementById(id);
      if (el && value != null && value !== "") el.value = value;
    };

    assign("nomeLista", data.nomeLista);
    assign(
      "descrizioneContrassegno",
      data.descrizioneContrassegno || data.nomeLista || ""
    );
    // Sempre 24 per Grottaglie
    assign("nConsiglieri", GROTTAGLIE_CONSIGLIERI);
    // Accetta ISO salvato; ignora vecchie bozze testuali non-ISO
    if (data.dataElezione && /^\d{4}-\d{2}-\d{2}$/.test(data.dataElezione)) {
      assign("dataElezione", data.dataElezione);
    }
    assign("cognome", data.cognome);
    assign("nome", data.nome);
    assign("cognomeConiuge", data.cognomeConiuge);
    assign("natoA", data.natoA);
    assign("dataNascita", data.dataNascita);
    assign("altroComune", data.altroComune);
    assign("domicilio", data.domicilio);
    assign("tipoDocumento", data.tipoDocumento);
    assign("tipoDocumentoAltro", data.tipoDocumentoAltro);
    assign("nDocumento", data.nDocumento);
    assign("dataFirma", data.dataFirma);
    assign("delegato", data.delegato);

    if (typeof data.includiDelega === "boolean") includiDelega.checked = data.includiDelega;
    delegatoTouched = Boolean(data.delegatoTouched);

    if (data.precompila) {
      precompila.checked = true;
      anagrafica.hidden = false;
    }

    if (data.logoDataUrl) {
      logoDataUrl = data.logoDataUrl;
      logoFileName = data.logoFileName || "logo-salvato";
      logoPreviewImg.src = logoDataUrl;
      logoPreview.classList.remove("is-empty");
      logoDropText.textContent = logoFileName;
      btnRimuoviLogo.hidden = false;
      btnRimuoviLogo.disabled = false;
    }

    syncDocAltroVisibility();
    setStatus("Bozza ripristinata da questo dispositivo.", "is-ok");
  }

  function clearDraft() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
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
    logoFileName = "";
    logoInput.value = "";
    logoPreview.classList.add("is-empty");
    logoPreviewImg.removeAttribute("src");
    logoDropText.textContent = "Carica immagine (PNG, JPG, WEBP, SVG)";
    btnRimuoviLogo.hidden = false;
    btnRimuoviLogo.disabled = true;
    updatePreview();
    scheduleSave();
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
      logoFileName = file.name;
      logoPreviewImg.src = logoDataUrl;
      logoPreview.classList.remove("is-empty");
      logoDropText.textContent = file.name;
      btnRimuoviLogo.hidden = false;
      btnRimuoviLogo.disabled = false;
      setStatus("Logo caricato in alto a destra sul modulo.", "is-ok");
      updatePreview();
      // Assicura il ridimensionamento dopo il decode dell’immagine
      const previewLogos = ["mLogo1", "mLogo2"].map((id) => document.getElementById(id)).filter(Boolean);
      previewLogos.forEach((img) => {
        if (img.complete) scalePreview();
        else img.addEventListener("load", () => scalePreview(), { once: true });
      });
      scheduleSave();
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
    const result = validate(d, { forPdf: true });
    if (!d.nomeLista) {
      setStatus("Inserisci il nome della lista (obbligatorio).", "is-error");
      $("#nomeLista").focus();
      return;
    }
    if (!d.descrizioneContrassegno) {
      setStatus("Inserisci la descrizione del contrassegno (obbligatoria).", "is-error");
      $("#descrizioneContrassegno").focus();
      return;
    }
    if (d.precompila && !result.ok) {
      setStatus(result.errors[0]?.message || "Correggi i campi evidenziati prima del PDF.", "is-error");
      const first = result.errors[0] && document.getElementById(result.errors[0].id);
      if (first) first.focus();
      return;
    }

    if (!window.jspdf || !window.html2canvas) {
      setStatus("Librerie PDF non disponibili. Ricarica la pagina.", "is-error");
      return;
    }

    // Normalizza n. documento in maiuscolo nel campo
    if ($("#nDocumento").value) $("#nDocumento").value = blank($("#nDocumento").value).toUpperCase();
    updatePreview();

    btnPdf.disabled = true;
    btnPdfHero.disabled = true;
    setStatus("Generazione PDF in corso…");

    const source = $("#moduloRoot");
    pdfCapture.innerHTML = "";
    const clone = source.cloneNode(true);
    $$(".a4-page", clone).forEach((page) => {
      page.classList.add("is-visible");
      page.style.display = "flex";
      page.style.flexDirection = "column";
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

      const filename = buildPdfFilename(d);
      pdf.save(filename);
      saveDraft();
      setStatus(`PDF scaricato: ${filename}`, "is-ok");
    } catch (err) {
      console.error(err);
      setStatus("Errore durante la generazione del PDF. Riprova.", "is-error");
    } finally {
      pdfCapture.innerHTML = "";
      updatePreview();
    }
  }

  form.addEventListener("input", (e) => {
    if (e.target && e.target.id === "nomeLista") syncDelegatoFromLista();
    if (e.target && e.target.id === "nDocumento") {
      const pos = e.target.selectionStart;
      e.target.value = e.target.value.toUpperCase();
      if (typeof pos === "number") e.target.setSelectionRange(pos, pos);
    }
    updatePreview();
    scheduleSave();
  });
  form.addEventListener("change", () => {
    syncDocAltroVisibility();
    updatePreview();
    scheduleSave();
  });

  precompila.addEventListener("change", () => {
    anagrafica.hidden = !precompila.checked;
    if (precompila.checked && !$("#dataFirma").value) {
      $("#dataFirma").value = todayIso();
    }
    if (precompila.checked) syncDelegatoFromLista();
    updatePreview();
    scheduleSave();
  });

  $("#delegato").addEventListener("input", () => {
    delegatoTouched = blank($("#delegato").value) !== blank($("#nomeLista").value);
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
  if (btnSalva) btnSalva.addEventListener("click", () => saveDraft(true));

  form.addEventListener("reset", () => {
    setTimeout(() => {
      anagrafica.hidden = true;
      $("#nConsiglieri").value = String(GROTTAGLIE_CONSIGLIERI);
      includiDelega.checked = true;
      delegatoTouched = false;
      clearLogo();
      clearDraft();
      clearFieldStates();
      syncDocAltroVisibility();
      setStatus("Campi svuotati.", "is-ok");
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

  const dataNascitaEl = $("#dataNascita");
  if (dataNascitaEl) dataNascitaEl.max = todayIso();

  if (btnRimuoviLogo && !logoDataUrl) {
    btnRimuoviLogo.hidden = false;
    btnRimuoviLogo.disabled = true;
  }

  restoreDraft();
  syncDocAltroVisibility();
  updatePreview();
  scalePreview();
})();
