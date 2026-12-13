const productimg = document.querySelector('.itemcontainerr');
let allItems = [];
const searchText = window.location.pathname.slice(1);

async function loadData() {
    try {
        const dbRes = await fetch('/get-my-data');
        allItems = await dbRes.json();

        loadproduct(searchText);

        if (!promotions && !slider1 && !slider2) return;

        const staticRes = await fetch('/data/clothsstorejson.json');
        const staticData = await staticRes.json();
        renderSliders(staticData);
    } catch (err) {
        console.error("Failed to load data:", err);
    }
}

function loadproduct(searchText) {
    const filtered = allItems.filter(item =>
        item.genre.toLowerCase().includes(searchText.toLowerCase())
    );

    productimg.innerHTML = filtered
        .map(item => `
            <div class="cardd" data-id="${item._id}">
                <div class="imag">
                    <img src="${item.imageurl}" alt="${item.name}">
                </div>
                <div class="dishtitle">
                    <h1>${item.name}</h1>
                </div>
            </div>`)
        .join('');
}

productimg.addEventListener('click', (e) => {
    const card = e.target.closest('.cardd');
    if (!card) return;   // clicked the gap between cards
    window.location.href = `/productpage/${card.dataset.id}`;
});

loadData();