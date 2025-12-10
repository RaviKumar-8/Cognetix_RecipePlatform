const API_URL = 'http://localhost:5000/api';
let isLoginMode = true;
let token = localStorage.getItem('token');

// DOM Elements
const authContainer = document.getElementById('auth-container');
const appContainer = document.getElementById('app-container');
const authForm = document.getElementById('authForm');
const recipeForm = document.getElementById('recipeForm');
const searchBox = document.getElementById('search-box');
const categoryFilter = document.getElementById('category-filter');

// 1. Initial Check
if (token) {
    showApp();
}

// 2. Auth Toggle (Login <-> Register)
document.getElementById('toggle-auth').addEventListener('click', () => {
    isLoginMode = !isLoginMode;
    document.getElementById('auth-title').innerText = isLoginMode ? 'Login' : 'Register';
    document.getElementById('auth-btn').innerText = isLoginMode ? 'Login' : 'Register';
    document.getElementById('toggle-text').innerHTML = isLoginMode 
        ? `Don't have an account? <span id="toggle-auth" onclick="toggleAuth()">Register</span>`
        : `Already have an account? <span id="toggle-auth" onclick="toggleAuth()">Login</span>`;
    // Re-attach listener due to innerHTML change
    document.getElementById('toggle-auth').addEventListener('click', () => document.getElementById('toggle-auth').click());
});

// 3. Handle Login/Register
authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const endpoint = isLoginMode ? '/login' : '/register';

    try {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();

        if (res.ok) {
            if (isLoginMode) {
                localStorage.setItem('token', data.token);
                token = data.token;
                showApp();
            } else {
                alert('Registration Successful! Please Login.');
                location.reload();
            }
        } else {
            document.getElementById('auth-error').innerText = data.error;
        }
    } catch (err) {
        document.getElementById('auth-error').innerText = "Server Error";
    }
});

// 4. Logout
document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('token');
    location.reload();
});

function showApp() {
    authContainer.classList.add('hidden');
    appContainer.classList.remove('hidden');
    fetchRecipes();
}

// 5. Fetch Recipes (with Search & Filter)
async function fetchRecipes() {
    const search = searchBox.value;
    const category = categoryFilter.value;
    
    try {
        const res = await fetch(`${API_URL}/recipes?search=${search}&category=${category}`);
        const recipes = await res.json();
        displayRecipes(recipes);
    } catch (err) {
        console.error("Error fetching recipes");
    }
}

// Event Listeners for Search & Filter
searchBox.addEventListener('input', fetchRecipes);
categoryFilter.addEventListener('change', fetchRecipes);

// 6. Display Recipes
function displayRecipes(recipes) {
    const container = document.getElementById('recipes-container');
    container.innerHTML = '';
    
    recipes.forEach(recipe => {
        const div = document.createElement('div');
        div.classList.add('recipe-card');
        div.innerHTML = `
            <img src="http://localhost:5000/${recipe.image}" alt="${recipe.title}">
            <div class="info">
                <h3>${recipe.title}</h3>
                <span class="badge">${recipe.category}</span>
                <p><strong>Ingredients:</strong> ${recipe.ingredients}</p>
                <p>${recipe.instructions}</p>
                <button class="delete-btn" onclick="deleteRecipe('${recipe._id}')">Delete</button>
            </div>
        `;
        container.appendChild(div);
    });
}

// 7. Add Recipe
recipeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', document.getElementById('title').value);
    formData.append('ingredients', document.getElementById('ingredients').value);
    formData.append('instructions', document.getElementById('instructions').value);
    formData.append('category', document.getElementById('category').value);
    formData.append('image', document.getElementById('image').files[0]);

    try {
        const res = await fetch(`${API_URL}/recipes`, {
            method: 'POST',
            headers: { 'Authorization': token }, // Send Token
            body: formData
        });

        if (res.ok) {
            recipeForm.reset();
            fetchRecipes();
        } else {
            alert('Failed to add recipe');
        }
    } catch (err) {
        alert('Error uploading');
    }
});

// 8. Delete Recipe
async function deleteRecipe(id) {
    if (confirm('Delete this recipe?')) {
        await fetch(`${API_URL}/recipes/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': token }
        });
        fetchRecipes();
    }
}