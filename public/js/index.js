const input = document.querySelector('.search input');
const result = document.querySelector('.weekcollection');
const btn = document.querySelector('.search button');
const searchdown = document.querySelector('.searchdown');
const slider1 = document.querySelector('.slider1');
const slider2 = document.querySelector('.slider2');
const promotions = document.querySelector('.promotion');
const editproduct = document.querySelector('.editproduct');
const tabslogo = document.querySelector('.tabslogo i');
const tabs = document.querySelector('.tabsdetails');

let allItems = [];


tabslogo.addEventListener('click', () => {
      if (tabs.style.display === 'none') {
        tabs.style.display = 'block';
      } else {
    tabs.style.display = 'none';
  }
}); 



async function loadData() {
    try {
        // 1. Fetch live data from your MongoDB API
        const dbRes = await fetch('/get-my-data');
        allItems = await dbRes.json(); 

        // If slider elements aren't on this page, don't bother fetching static data or rendering
        if (!promotions && !slider1 && !slider2) {
            return;
        }

        // 2. Fetch static data for sliders
        const staticRes = await fetch('/data/clothsstorejson.json');
        const staticData = await staticRes.json();
        
        // Initializing the UI
        renderSliders(staticData);
    } catch (err) {
        console.error("Failed to load data:", err);
    }
}

function renderSliders(data) {
    // Promotions
    if (promotions) {
        data.promotion.forEach(imgs => {
            promotions.innerHTML = `
                <div class="radiobtn3">
                    <input type="radio" name="size3" id="im7"><input type="radio" name="size3" id="im8" checked><input type="radio" name="size3" id="im9">
                </div>
                <div class="slidertitle"><p>promotion</p></div>
                <div class="promotiontrack">
                    <img src="${imgs.img1}"><img src="${imgs.img2}"><img src="${imgs.img3}">
                </div>`;
        });
    }

    // Slider 1
    if (slider1) {
        data.slider1.forEach(imgs => {
            slider1.innerHTML = `
                <div class="radiobtn2">
                    <input type="radio" name="size" id="im1"><input type="radio" name="size" id="im2" checked><input type="radio" name="size" id="im3">
                </div>
                <div class="slidertrack">
                    <img src="${imgs.img1}"><img src="${imgs.img2}"><img src="${imgs.img3}">
                </div>`;
        });
    }

    // Slider 2
    if (slider2) {
        data.slider2.forEach(imgs => {
            slider2.innerHTML = `
                <div class="radiobtn1">
                    <input type="radio" name="size1" id="im4"><input type="radio" name="size1" id="im5" checked><input type="radio" name="size1" id="im6">
                </div>
                <div class="slidertrack2">
                    <img src="${imgs.img1}"><img src="${imgs.img2}"><img src="${imgs.img3}">
                </div>`;
        });
    }
}

function handleSearch() {
    // If search inputs aren't on the page, stop immediately
    if (!input || !result) {
        return;
    }

    const query = input.value.toLowerCase();

    // MATCHED TO SCHEMA: name, color, genre
    const filteredItems = allItems.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.color.toLowerCase().includes(query) ||
        item.genre.toLowerCase().includes(query)
    );

    const forcedLimit = filteredItems.slice(0, 12);
    result.innerHTML = "";

    const whole = document.createElement("div"); 
    whole.className = "whole"; 
    const itemContainer = document.createElement("div"); 
    itemContainer.className = "items-wrapper"; 

    forcedLimit.forEach(item => {
        const div = document.createElement("div");
        div.className = "item-card fade-in"; 
        // MATCHED TO SCHEMA: imageSrc and name
        div.innerHTML = `
            <img src="${item.imageurl}" alt="${item.name}">
            <h1>${item.name}</h1>
            <p class="price">$ ${item.price}</p>
            <div class="itemnoverlay">
                <div class="addtocardbtn">
  <a href="/addproduct/${item._id}" class="btn-text">add to cart</a>
</div>
            </div>
        `;
        itemContainer.appendChild(div); 
    });
    
    whole.appendChild(itemContainer); 
    result.appendChild(whole);
}

// Only attach listener loops if input elements exist
if (input && searchdown) {
    input.addEventListener("input", () => {
        const query = input.value.toLowerCase();
        if (query === "") {
            searchdown.innerHTML = "";
            searchdown.style.display = "none";
            return;
        }

        const filtered = allItems.filter(item => item.name.toLowerCase().includes(query)).slice(0, 3);
        searchdown.innerHTML = "";
        const container = document.createElement("div");
        container.className = "container";

        filtered.forEach(item => {
    const div = document.createElement("div");
    div.className = "containerelemtns";
    div.innerHTML = `<img src="${item.imageurl}"><h1>${item.name}</h1>`;
    
    // Added comma after 'click' and used backticks for string interpolation
    div.addEventListener('click', () => {
        window.location.href = `/productpage/${item._id}`;
    });

    container.appendChild(div);
});

        searchdown.appendChild(container);
        searchdown.style.display = "block";
    });
}

if (btn) {
    btn.addEventListener("click", handleSearch);
}
if (input) {
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") handleSearch(); });
}

// Auto-Slider Initiation
function startAutoSlider(radioGroupName) {
    const radios = document.querySelectorAll(`input[name="${radioGroupName}"]`);
    if (radios.length === 0) return;
    let currentIndex = 0;
    setInterval(() => {
        currentIndex = (currentIndex + 1) % radios.length;
        radios[currentIndex].checked = true; 
    }, 4000);
}

async function editproducts() {
    // If editproduct container isn't on this page (like home page), stop here
    if (!editproduct) {
        return;
    }

    try {
        const response = await fetch('/get-my-data');
        allItems = await response.json(); 

        // 2. Clear the edit container before adding new items
        editproduct.innerHTML = "<h2>All Products</h2>";

            const productDivcontainer = document.createElement('div');
            productDivcontainer.className = 'edit-item-rowcontainer';
            
            allItems.forEach(itemm => {

            const productDiv = document.createElement('div');
            productDiv.className = 'edit-item-row';
            
            productDiv.innerHTML = `
                <img src="${itemm.imageurl}" alt="${itemm.name}" style="width: 50px; height: 50px;">
                <span>${itemm.name} - $${itemm.price}</span>
                <a href='http://localhost:3000/edit/${itemm._id}'><button>Select</button></a>
            `;
            
            productDivcontainer.appendChild(productDiv);
            editproduct.appendChild(productDivcontainer);
        });

    } catch (err) {
        console.error("Error fetching all products:", err);
        editproduct.innerHTML = "<p>Error loading products.</p>";
    }
}
const profile = document.querySelector('.profile i');
const useractions = document.querySelector('.useractions');
if (profile && useractions) {
    profile.addEventListener('click', () => {
      if (useractions.style.display === 'flex') {
        useractions.style.display = 'none';
      } else {
        useractions.style.display = 'flex';
      }
    });
}
// Run the load
loadData().then(() => {
    startAutoSlider('size');
    startAutoSlider('size1'); 
    startAutoSlider('size3'); 
    editproducts();
    updateOrdersCount();
});