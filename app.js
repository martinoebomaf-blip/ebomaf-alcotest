// State Management
let state = {
    controllerName: localStorage.getItem('ebomaf_controller') || '',
    date: new Date().toISOString().split('T')[0],
    drivers: JSON.parse(localStorage.getItem('ebomaf_reports')) || [],
    currentPhotos: {
        driver: null,
        result: null
    }
};

// DOM Elements
const views = {
    start: document.getElementById('view-start'),
    form: document.getElementById('view-form'),
    summary: document.getElementById('view-summary')
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('today-date').value = state.date;
    document.getElementById('controller-name').value = state.controllerName;
    
    setupEventListeners();
    renderSummary();
});

function setupEventListeners() {
    // Start Journey
    document.getElementById('btn-start').addEventListener('click', () => {
        const name = document.getElementById('controller-name').value.trim();
        if (!name) return showToast("Veuillez entrer votre nom.");
        
        state.controllerName = name;
        localStorage.setItem('ebomaf_controller', name);
        switchView('form');
    });

    // Photo Uploads
    document.getElementById('photo-driver-upload').addEventListener('click', () => {
        document.getElementById('input-driver-photo').click();
    });

    document.getElementById('photo-result-upload').addEventListener('click', () => {
        document.getElementById('input-result-photo').click();
    });

    document.getElementById('input-driver-photo').addEventListener('change', (e) => handlePhoto(e, 'driver'));
    document.getElementById('input-result-photo').addEventListener('change', (e) => handlePhoto(e, 'result'));

    // Result Buttons
    document.querySelectorAll('.btn-result').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.btn-result').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById('test-result').value = btn.dataset.result;
        });
    });

    // Actions
    document.getElementById('btn-next').addEventListener('click', () => saveReport(false));
    document.getElementById('btn-summary').addEventListener('click', () => saveReport(true));
    document.getElementById('btn-add-more').addEventListener('click', () => switchView('form'));
    document.getElementById('btn-generate-pdf').addEventListener('click', generatePDF);
}

function handlePhoto(event, type) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 800;
            const MAX_HEIGHT = 800;
            let width = img.width;
            let height = img.height;

            if (width > height) {
                if (width > MAX_WIDTH) {
                    height *= MAX_WIDTH / width;
                    width = MAX_WIDTH;
                }
            } else {
                if (height > MAX_HEIGHT) {
                    width *= MAX_HEIGHT / height;
                    height = MAX_HEIGHT;
                }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);

            const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
            
            state.currentPhotos[type] = compressedDataUrl;
            const preview = document.getElementById(`preview-${type}`);
            preview.innerHTML = `<img src="${compressedDataUrl}" />`;
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function saveReport(goToSummary) {
    const driverName = document.getElementById('driver-name').value.trim();
    const driverPhone = document.getElementById('driver-phone').value.trim();
    const vehiclePlate = document.getElementById('vehicle-plate').value.trim();
    const result = document.getElementById('test-result').value;

    if (!driverName || !vehiclePlate || !result || !state.currentPhotos.driver || !state.currentPhotos.result) {
        return showToast("Veuillez remplir tous les champs et prendre les photos.");
    }

    const report = {
        id: Date.now(),
        driverName,
        driverPhone,
        vehiclePlate,
        result,
        photoDriver: state.currentPhotos.driver,
        photoResult: state.currentPhotos.result,
        timestamp: new Date().toLocaleTimeString()
    };

    state.drivers.push(report);
    
    try {
        localStorage.setItem('ebomaf_reports', JSON.stringify(state.drivers));
    } catch (e) {
        state.drivers.pop();
        console.error("Storage error:", e);
        return showToast("Erreur: Espace de stockage insuffisant. Veuillez générer le PDF et effacer des données.");
    }

    resetForm();
    showToast("Rapport enregistré.");

    if (goToSummary) {
        renderSummary();
        switchView('summary');
    }
}

function resetForm() {
    document.getElementById('driver-name').value = '';
    document.getElementById('driver-phone').value = '';
    document.getElementById('vehicle-plate').value = '';
    document.getElementById('test-result').value = '';
    document.querySelectorAll('.btn-result').forEach(b => b.classList.remove('active'));
    
    state.currentPhotos = { driver: null, result: null };
    document.getElementById('preview-driver').innerHTML = '<span>Prendre la photo</span>';
    document.getElementById('preview-result').innerHTML = '<span>Prendre la photo</span>';
}

function switchView(viewName) {
    Object.values(views).forEach(v => v.classList.remove('active'));
    views[viewName].classList.add('active');
}

function renderSummary() {
    const list = document.getElementById('drivers-list');
    list.innerHTML = '';

    if (state.drivers.length === 0) {
        list.innerHTML = '<p style="text-align:center;color:#888;">Aucun contrôle pour le moment.</p>';
        return;
    }

    state.drivers.forEach((d, index) => {
        const item = document.createElement('div');
        item.className = 'driver-item';
        item.innerHTML = `
            <div class="driver-info">
                <h3>${d.driverName}</h3>
                <p>${d.vehiclePlate} - ${d.timestamp}</p>
            </div>
            <div style="display: flex; align-items: center; gap: 10px;">
                <span class="badge badge-${d.result.toLowerCase()}">${d.result}</span>
                <button class="btn-delete" data-index="${index}" style="background: none; border: none; color: #dc3545; cursor: pointer; padding: 5px;">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                </button>
            </div>
        `;
        list.appendChild(item);
    });

    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = e.currentTarget.getAttribute('data-index');
            deleteReport(index);
        });
    });
}

function deleteReport(index) {
    if (confirm("Êtes-vous sûr de vouloir supprimer ce rapport ?")) {
        state.drivers.splice(index, 1);
        try {
            localStorage.setItem('ebomaf_reports', JSON.stringify(state.drivers));
            renderSummary();
            showToast("Rapport supprimé.");
        } catch (e) {
            console.error("Storage error:", e);
            showToast("Erreur lors de la suppression.");
        }
    }
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
}

// PDF Generation
async function generatePDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const blue = [0, 149, 218];
    const red = [237, 28, 36];

    showToast("Génération du PDF en cours...");

    for (let i = 0; i < state.drivers.length; i++) {
        const d = state.drivers[i];
        if (i > 0) doc.addPage();

        // Header Background
        doc.setFillColor(245, 247, 246);
        doc.rect(0, 0, 210, 40, 'F');
        
        // Add Logo
        const logoImg = document.getElementById('app-logo');
        if (logoImg && logoImg.complete) {
            // Draw logo centered (adjust dimensions based on aspect ratio)
            // Logo is roughly 2:1 width:height, we'll give it a max width of 50
            doc.addImage(logoImg, 'PNG', 80, 5, 50, 25);
        } else {
            doc.setTextColor(blue[0], blue[1], blue[2]);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(22);
            doc.text("EBOMAF", 105, 15, { align: "center" });
        }

        doc.setTextColor(51, 51, 51);
        doc.setFontSize(14);
        doc.text("Rapport d’alcotest journalier", 105, 30, { align: "center" });
        
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text(`Contrôleur : ${state.controllerName}`, 15, 38);
        doc.text(`Date : ${state.date}`, 195, 38, { align: "right" });

        // Content
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("DÉTAILS DU CHAUFFEUR", 15, 50);
        doc.line(15, 52, 195, 52);

        doc.setFont("helvetica", "normal");
        doc.text(`Nom : ${d.driverName}`, 15, 60);
        doc.text(`Téléphone : ${d.driverPhone || 'N/A'}`, 15, 67);
        doc.text(`Véhicule : ${d.vehiclePlate}`, 15, 74);

        // Result Section
        doc.setFont("helvetica", "bold");
        doc.text("RÉSULTAT DU TEST", 15, 85);
        
        const resultColor = d.result === 'POSITIF' ? red : [40, 167, 69];
        doc.setTextColor(resultColor[0], resultColor[1], resultColor[2]);
        doc.setFontSize(16);
        doc.text(d.result, 15, 93);
        doc.setTextColor(0, 0, 0);

        // Photos
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text("PREUVES PHOTOS", 15, 105);

        // Driver Photo
        try {
            doc.addImage(d.photoDriver, 'JPEG', 15, 110, 80, 80);
            doc.setFontSize(10);
            doc.text("Photo du chauffeur", 15, 195);
        } catch (e) { console.error(e); }

        // Result Photo
        try {
            doc.addImage(d.photoResult, 'JPEG', 110, 110, 80, 80);
            doc.text("Preuve du test", 110, 195);
        } catch (e) { console.error(e); }

        // Footer
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Généré le ${new Date().toLocaleString()} - Page ${i + 1}/${state.drivers.length}`, 105, 285, { align: "center" });
    }

    doc.save(`Rapport_Alcool_EBOMAF_${state.date}.pdf`);
    showToast("PDF Téléchargé !");
    
    // Clear data after submission? Optional.
    // if(confirm("Voulez-vous effacer les données de cette journée ?")) {
    //     state.drivers = [];
    //     localStorage.removeItem('ebomaf_reports');
    //     renderSummary();
    // }
}
