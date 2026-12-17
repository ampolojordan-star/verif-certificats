(function () {
  var container = document.getElementById("resultat");
  var certificateId = new URLSearchParams(window.location.search).get("id");

  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function addInfo(parent, label, value, className) {
    var row = element("div", "info-row");
    row.appendChild(element("div", "info-label", label));
    row.appendChild(element("div", "info-value" + (className ? " " + className : ""), value || "—"));
    parent.appendChild(row);
  }

  function showSearch() {
    var card = document.getElementById("certificate-card");
    if (card) card.classList.add("all-certificates");

    var section = element("div", "search-box");
    section.appendChild(element("p", "", "Entrez le numéro du certificat pour vérifier son authenticité :"));
    var form = element("form");
    form.method = "get";
    var input = element("input");
    input.type = "text";
    input.name = "id";
    input.placeholder = "Ex. : CERT-2026-001";
    input.required = true;
    input.setAttribute("aria-label", "Numéro du certificat");
    form.appendChild(input);
    var button = element("button", "", "Vérifier le certificat");
    button.type = "submit";
    form.appendChild(button);
    section.appendChild(form);

    var status = element("div", "", "Chargement des codes QR...");
    status.id = "home-qr-status";
    status.style.textAlign = "center";
    status.style.marginTop = "15px";
    status.style.color = "#666";

    var grid = element("div", "home-qr-grid");
    grid.id = "home-qr-grid";
    container.replaceChildren(section, status, grid);

    loadCertificates().then(function (certificates) {
      var count = 0;
      certificates.forEach(function (certificate) {
        if (certificate.statut.toLowerCase() !== "valide") return;

        var verificationUrl = new URL(window.location.href);
        verificationUrl.search = "";
        verificationUrl.hash = "";
        verificationUrl.searchParams.set("id", certificate.id);

        var cell = element("div", "home-qr-cell");
        var qrCode = element("div");
        cell.appendChild(qrCode);
        new QRCode(qrCode, {
          text: verificationUrl.toString(),
          width: 150,
          height: 150,
          correctLevel: QRCode.CorrectLevel.H
        });

        cell.appendChild(element("div", "home-qr-number", certificate.id));
        cell.appendChild(element("div", "home-qr-name", certificate.nom));

        var download = element("a", "home-qr-download", "Télécharger le QR");
        download.href = "#";
        download.addEventListener("click", function (event) {
          event.preventDefault();
          var image = qrCode.querySelector("canvas, img");
          if (!image) return;
          var link = element("a");
          link.href = image.tagName === "CANVAS" ? image.toDataURL("image/png") : image.src;
          link.download = certificate.id + ".png";
          link.click();
        });
        cell.appendChild(download);
        grid.appendChild(cell);
        count++;
      });
      status.textContent = count
        ? count + " code" + (count > 1 ? "s" : "") + " QR disponible" + (count > 1 ? "s" : "")
        : "Aucun code QR disponible.";
    }).catch(function (error) {
      status.textContent = error.message;
    });
  }

  function showNotFound(id) {
    var message = element("div", "badge-erreur", "Certificat introuvable (" + id + ").");
    var link = element("a", "", "Faire une nouvelle recherche");
    link.href = window.location.pathname;
    var wrapper = element("div");
    wrapper.style.textAlign = "center";
    wrapper.style.marginTop = "15px";
    wrapper.appendChild(link);
    container.replaceChildren(message, wrapper);
  }

  function showCertificate(certificate) {
    var valid = certificate.statut.toLowerCase() === "valide";
    var content = document.createDocumentFragment();
    content.appendChild(element(
      "div",
      valid ? "badge-valide" : "badge-erreur",
      (valid ? "✅ CERTIFICAT AUTHENTIQUE" : "❌ CERTIFICAT NON VALIDE") + " (" + certificate.statut + ")"
    ));

    addInfo(content, "Numéro", certificate.id);
    addInfo(content, "Titulaire", certificate.nom, "nom-candidat");
    addInfo(content, "Formation", certificate.formation);
    addInfo(content, "Session", certificate.session);
    addInfo(content, "Date", certificate.date);
    if (certificate.validite) addInfo(content, "Validité", certificate.validite);

    var pdfLink = element("a", "btn-pdf", "📄 Voir / Télécharger le certificat (PDF)");
    pdfLink.href = encodeURIComponent(certificate.id) + ".pdf";
    pdfLink.target = "_blank";
    pdfLink.rel = "noopener";
    content.appendChild(pdfLink);

    var qrSection = element("div", "qr-section");
    qrSection.appendChild(element("p", "", "Scannez ce QR code pour vérifier à nouveau le certificat :"));
    var qrCode = element("div", "qr-code");
    qrCode.setAttribute("role", "img");
    qrCode.setAttribute("aria-label", "QR code de vérification du certificat " + certificate.id);
    qrSection.appendChild(qrCode);
    content.appendChild(qrSection);
    container.replaceChildren(content);

    var verificationUrl = new URL(window.location.href);
    verificationUrl.search = "";
    verificationUrl.searchParams.set("id", certificate.id);
    new QRCode(qrCode, {
      text: verificationUrl.toString(),
      width: 200,
      height: 200,
      correctLevel: QRCode.CorrectLevel.H
    });
  }

  if (!certificateId || !certificateId.trim()) {
    showSearch();
    return;
  }

  loadCertificates().then(function (certificates) {
    var requestedId = certificateId.trim().toUpperCase();
    var certificate = certificates.find(function (item) {
      return item.id.toUpperCase() === requestedId;
    });
    if (certificate) showCertificate(certificate);
    else showNotFound(certificateId.trim());
  }).catch(function (error) {
    container.replaceChildren(element("div", "badge-erreur", error.message));
  });
})();
