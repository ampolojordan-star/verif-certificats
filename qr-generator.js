const baseInput = document.getElementById('base');
const statusMessage = document.getElementById('status');
const grid = document.getElementById('grid');

baseInput.value = localStorage.getItem('base') || new URL('./', window.location.href).href;

async function gen() {
    grid.replaceChildren();
    statusMessage.textContent = 'Chargement des certificats...';

    try {
        const verificationBase = new URL(baseInput.value.trim(), window.location.href);
        if (!['http:', 'https:'].includes(verificationBase.protocol)) {
            throw new Error('L’adresse de vérification doit commencer par http:// ou https://.');
        }
        verificationBase.search = '';
        verificationBase.hash = '';
        baseInput.value = verificationBase.href;
        localStorage.setItem('base', verificationBase.href);

        const response = await fetch('donnees.csv');
        if (!response.ok) throw new Error(`Impossible de charger donnees.csv (HTTP ${response.status}).`);

        const rows = parseCSV(await response.text());
        if (!rows.length) throw new Error('Le fichier donnees.csv est vide.');

        const headers = rows.shift().map(header => header.trim().toLowerCase());
        const column = name => headers.indexOf(name.toLowerCase());
        const idColumn = column('id');
        if (idColumn === -1) throw new Error('La colonne ID est absente de donnees.csv.');

        const records = rows.filter(row =>
            row[idColumn] && (column('statut') === -1 || (row[column('statut')] || '').trim().toLowerCase() === 'valide')
        );
        if (!records.length) throw new Error('Aucun certificat valide n’a été trouvé dans le CSV.');

        records.forEach(record => {
            const value = name => {
                const index = column(name);
                return index === -1 ? '' : (record[index] || '').replace(/\s+/g, ' ').trim();
            };
            const id = value('id');
            const url = new URL(verificationBase.href);
            url.searchParams.set('id', id);

            const cell = document.createElement('div');
            cell.className = 'cell';
            const qr = document.createElement('div');
            new QRCode(qr, {
                text: url.toString(),
                width: 500,
                height: 500,
                correctLevel: QRCode.CorrectLevel.H
            });
            cell.appendChild(qr);

            for (const text of [value('nom'), value('formation'), id]) {
                const line = document.createElement('div');
                line.className = 'l';
                line.textContent = text;
                cell.appendChild(line);
            }

            const download = document.createElement('a');
            download.href = '#';
            download.textContent = 'Télécharger';
            download.addEventListener('click', event => {
                event.preventDefault();
                const image = qr.querySelector('img');
                const canvas = qr.querySelector('canvas');
                const dataUrl = image?.src || canvas?.toDataURL('image/png');
                if (!dataUrl) {
                    statusMessage.textContent = `Impossible de générer le QR du certificat ${id}.`;
                    return;
                }
                const link = document.createElement('a');
                link.href = dataUrl;
                link.download = `${id}.png`;
                link.click();
            });
            cell.appendChild(download);
            grid.appendChild(cell);
        });

        statusMessage.textContent = `${records.length} code(s) QR généré(s).`;
    } catch (error) {
        console.error(error);
        statusMessage.textContent = `Erreur : ${error.message}`;
    }
}

gen();
