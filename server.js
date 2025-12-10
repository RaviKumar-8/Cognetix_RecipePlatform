const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

const JWT_SECRET = 'mysecretkey123'; // Real projects lo env file lo pettali

// 1. MongoDB Connect
mongoose.connect('mongodb://127.0.0.1:27017/recipeApp')
  .then(() => console.log("Connected to MongoDB"))
  .catch(err => console.error("MongoDB Connection Error:", err));

// 2. Schemas & Models
// User Schema
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true }
});
const User = mongoose.model('User', userSchema);

// Recipe Schema (Updated with Category)
const recipeSchema = new mongoose.Schema({
    title: { type: String, required: true },
    ingredients: { type: String, required: true },
    instructions: { type: String, required: true },
    category: { type: String, required: true }, // New Field
    image: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // Link recipe to user
});
const Recipe = mongoose.model('Recipe', recipeSchema);

// 3. Middleware for Authentication
const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization'];
    if (!token) return res.status(401).json({ error: "Access Denied. Please Login." });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Invalid Token" });
        req.user = user;
        next();
    });
};

// 4. File Upload
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage: storage });

// 5. Routes

// REGISTER
app.post('/api/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) return res.status(400).json({ error: "All fields required" });

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({ username, password: hashedPassword });
        await newUser.save();
        res.json({ message: "User registered successfully!" });
    } catch (err) {
        res.status(500).json({ error: "Error registering user. Username might be taken." });
    }
});

// LOGIN
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const user = await User.findOne({ username });
        if (!user) return res.status(400).json({ error: "User not found" });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ error: "Invalid password" });

        const token = jwt.sign({ id: user._id }, JWT_SECRET);
        res.json({ token, username });
    } catch (err) {
        res.status(500).json({ error: "Login failed" });
    }
});

// GET RECIPES (With Search & Filter)
app.get('/api/recipes', async (req, res) => {
    try {
        const { search, category } = req.query;
        let query = {};

        if (search) {
            query.title = { $regex: search, $options: 'i' }; // Case insensitive search
        }
        if (category && category !== 'All') {
            query.category = category;
        }

        const recipes = await Recipe.find(query);
        res.json(recipes);
    } catch (err) {
        res.status(500).json({ error: "Error fetching recipes" });
    }
});

// ADD RECIPE (Protected)
app.post('/api/recipes', authenticateToken, upload.single('image'), async (req, res) => {
    try {
        const { title, ingredients, instructions, category } = req.body;
        if (!req.file) return res.status(400).json({ error: "Image is required" });

        const newRecipe = new Recipe({
            title, ingredients, instructions, category,
            image: req.file.path,
            userId: req.user.id
        });
        await newRecipe.save();
        res.json(newRecipe);
    } catch (err) {
        res.status(500).json({ error: "Error adding recipe" });
    }
});

// DELETE RECIPE (Protected)
app.delete('/api/recipes/:id', authenticateToken, async (req, res) => {
    try {
        await Recipe.findByIdAndDelete(req.params.id);
        res.json({ message: "Deleted successfully" });
    } catch (err) {
        res.status(500).json({ error: "Error deleting recipe" });
    }
});

app.listen(5000, () => console.log("Server running on port 5000"));