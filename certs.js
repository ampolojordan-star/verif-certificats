(function (global) {
  function parseCSV(text) {
    var rows = [];
    var row = [];
    var value = "";
    var quoted = false;

    text = text.replace(/^\uFEFF/, "");
    for (var i = 0; i < text.length; i++) {
      var character = text[i];
      if (quoted) {
        if (character === '"' && text[i + 1] === '"') {
          value += '"';
          i++;
        } else if (character === '"') {
          quoted = false;
        } else {
          value += character;
        }
      } else if (character === '"' && value === "") {
        quoted = true;
      } else if (character === ";") {
        row.push(value.trim());
        value = "";
      } else if (character === "\n" || character === "\r") {
        if (character === "\r" && text[i + 1] === "\n") i++;
        row.push(value.trim());
        if (row.some(function (cell) { return cell !== ""; })) rows.push(row);
        row = [];
        value = "";
      } else {
        value += character;
      }
    }

    if (quoted) throw new Error("Le fichier CSV contient un champ entre guillemets incomplet.");
    row.push(value.trim());
    if (row.some(function (cell) { return cell !== ""; })) rows.push(row);
    return rows;
  }

  function parseCertificates(text) {
    var rows = parseCSV(text);
    if (rows.length < 2) throw new Error("Le fichier CSV ne contient aucun certificat.");

    var headers = rows.shift().map(function (header) { return header.trim().toLowerCase(); });
    var requiredHeaders = ["id", "nom", "formation", "session", "date", "statut"];
    var columns = {};
    requiredHeaders.forEach(function (header) {
      columns[header] = headers.indexOf(header);
      if (columns[header] === -1) throw new Error("Colonne manquante dans le fichier CSV : " + header);
    });
    columns.validite = headers.indexOf("validité");

    var seenIds = {};
    return rows.map(function (cells, index) {
      var certificate = {};
      requiredHeaders.forEach(function (header) {
        certificate[header] = (cells[columns[header]] || "").replace(/\s+/g, " ").trim();
      });
      certificate.validite = columns.validite === -1
        ? ""
        : (cells[columns.validite] || "").replace(/\s+/g, " ").trim();

      if (!certificate.id || !certificate.nom || !certificate.statut) {
        throw new Error("Données incomplètes à la ligne " + (index + 2) + " du fichier CSV.");
      }
      if (seenIds[certificate.id.toUpperCase()]) {
        throw new Error("Numéro de certificat en double : " + certificate.id);
      }
      seenIds[certificate.id.toUpperCase()] = true;
      return certificate;
    });
  }

  global.loadCertificates = function () {
    return fetch("donnees.csv").then(function (response) {
      if (!response.ok) throw new Error("Impossible de charger donnees.csv (" + response.status + ").");
      return response.text();
    }).then(parseCertificates);
  };
})(window);