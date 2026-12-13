const input = document.querySelector('.search input');
const result = document.querySelector('.weekcollection');
const btn = document.querySelector('.search button')
const searchdown = document.querySelector('.searchdown')
const slider1 = document.querySelector('.slider1')
const slider2 = document.querySelector('.slider2')
const promotions = document.querySelector('.promotion')

const res = await fetch('/data/clothsstorejson.json');
const data = await res.json();
const tshirts = data["t-shirt"];
const allItems = tshirts;
const sliderimg = data["slider1"];
const sliderimg2 = data["slider2"];

sliderimg.forEach(imgs => {
    slider1.innerHTML =`<div class="radiobtn2">
    <input type="radio" name="size"id="im1">
    <input type="radio" name="size"id="im2" checked>
    <input type="radio" name="size"id="im3">
    </div>
    <div class="slidertrack">
    <img src="${imgs.img1}" alt="slider image 1">
        <img src="${imgs.img2}" alt="slider image 2">
        <img src="${imgs.img3}" alt="slider image 3">
        </div>
    `;
});

sliderimg2.forEach(imgs => {
    
    slider2.innerHTML =`<div class="radiobtn1">
    <input type="radio" name="size1"id="im4">
    <input type="radio" name="size1"id="im5" checked>
    <input type="radio" name="size1"id="im6">
</div>
    <div class="slidertrack2">
    <img src="${imgs.img1}" alt="slider image 1">
        <img src="${imgs.img2}" alt="slider image 2">
        <img src="${imgs.img3}" alt="slider image 3">
        </div>
    `;
});

function handleSearch() {
    const query = input.value.toLowerCase();

    const filteredItems = allItems.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.color.toLowerCase().includes(query) ||
        item.size.toLowerCase().includes(query)
    );

const forcedLimit = filteredItems.slice(0, 12);
    result.innerHTML = "";

    const whole = document.createElement("div"); 
    whole.className = "whole"; 
    const img = document.createElement("div"); 
    img.className = "img"; 
    const itemContainer = document.createElement("div"); 
    itemContainer.className = "items-wrapper"; 
    img.innerHTML = `<img src="blob.png">`;

    forcedLimit.forEach(item => {
        const div = document.createElement("div");
        div.className = "item-card"; 
        div.style.position = "relative";
        div.innerHTML = `
            <img src="${item.poster}" alt="${item.title}">
            <h1>${item.title}</h1>
            <div class="itemnoverlay">
                <div class="addtocardbtn"><p class="btn-text">add to cart</p></div>
                </div>
        `;
        
        itemContainer.appendChild(div); 
    
        div.classList.add("fade-in")
        img.classList.add("fade-in") 
        
    });
    whole.appendChild(itemContainer); 
    whole.appendChild(img); 
    result.appendChild(whole);
}
input.addEventListener("input", () => {
    const query = input.value.toLowerCase();

    const filteredItems = allItems.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.color.toLowerCase().includes(query) ||
        item.size.toLowerCase().includes(query)
    );

const searchLimit = filteredItems.slice(0, 3);
searchdown.innerHTML="";
const container = document.createElement("div");
container.className= "container";
searchLimit.forEach(item => {
const containerelemtns = document.createElement("div");
containerelemtns.className= "containerelemtns";
containerelemtns.innerHTML=`
            <img src="${item.poster}" alt="${item.title}">
            <h1>${item.title}</h1>`

container.appendChild(containerelemtns);
searchdown.style.display = "block";
searchdown.style.opacity= "1";
searchdown.style.height= "100%";
});
searchdown.appendChild(container);
if (input.value === "") {
    searchdown.innerHTML = "";
    searchdown.style.display = "none";
}
});
btn.addEventListener("click", handleSearch);

input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        handleSearch();
    }
});
function startAutoSlider(radioGroupName) {
 const radios = document.querySelectorAll(`input[name="${radioGroupName}"]`);
 let currentIndex = 0;
 setInterval(() => {
 currentIndex = (currentIndex + 1) % radios.length;
 radios[currentIndex].checked = true; }, 4000); // 4000ms = 4 seconds per image
}

// Start the automation for both sliders
startAutoSlider('size');
startAutoSlider('size1'); 
startAutoSlider('size3'); 

