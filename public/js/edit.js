const _id = window.location.pathname.split('/').pop();
const dbRes = await fetch('/get-my-data');
        allItems = await dbRes.json();
const item = allItems.find(item => item._id===_id);
