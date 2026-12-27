
// Booktalk backend address
const API_URL = "http://localhost:5000/api";

// HTML elements
const booksContainer = document.getElementById("booksContainer");
const shelfContainer = document.getElementById("shelfContainer");
const searchInput = document.getElementById("searchInput");

const authModal = document.getElementById("authModal");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authSubmit = document.getElementById("authSubmit");
const authMessage = document.getElementById("authMessage");

const usernameGroup = document.getElementById("usernameGroup");
const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const loginNavBtn = document.getElementById("loginNavBtn");
const signupNavBtn = document.getElementById("signupNavBtn");
const logoutBtn = document.getElementById("logoutBtn");

const toast = document.getElementById("toast");

// Website data
let allBooks = [];
let currentShelf = [];
let authMode = "login";
let selectedShelfStatus = "All";

// Show a small notification
function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2800);
}

// Prevent HTML characters in book information from becoming HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];
    });
}

// Load books from the backend
async function loadBooks() {
    try {
        const response = await fetch(`${API_URL}/books`);
        const books = await response.json();

        if (!response.ok) {
            throw new Error(books.message || "Could not load books.");
        }

        allBooks = books;
        displayBooks(allBooks);

    } catch (error) {
        booksContainer.innerHTML =
            `<p class="empty-message">Could not connect to the server. Please check that your backend is running.</p>`;

        console.error("Books error:", error);
    }
}

// Display book cards on the home page
function displayBooks(books) {
    if (!books || books.length === 0) {
        booksContainer.innerHTML =
            `<p class="empty-message">No books found yet. Add books to your database to see them here.</p>`;
        return;
    }

    booksContainer.innerHTML = books.map((book, index) => `
        <article class="book-card">
            <div class="cover cover-${(index % 4) + 1}">
                <h3>${escapeHTML(book.title)}</h3>
            </div>

            <div class="book-info">
                <h3>${escapeHTML(book.title)}</h3>
                <p class="author">by ${escapeHTML(book.author)}</p>
                <p class="genre">${escapeHTML(book.genre || "General")}</p>

                <button class="card-button add-book-btn" data-book-id="${book.id}">
                    + Add to my shelf
                </button>
            </div>
        </article>
    `).join("");
}

// Search books by title or author
searchInput.addEventListener("input", () => {
    const searchTerm = searchInput.value.toLowerCase().trim();

    const filteredBooks = allBooks.filter(book => {
        const title = (book.title || "").toLowerCase();
        const author = (book.author || "").toLowerCase();

        return title.includes(searchTerm) || author.includes(searchTerm);
    });

    displayBooks(filteredBooks);
});

// Open the login/signup popup
function openAuthModal(mode) {
    authMode = mode;
    authForm.reset();
    authMessage.textContent = "";

    if (authMode === "signup") {
        authTitle.textContent = "Create an account";
        authDescription.textContent = "Join Booktalk and start your reading journey.";
        authSubmit.textContent = "Create account";
        usernameGroup.classList.remove("hidden");
        usernameInput.required = true;
        document.getElementById("switchText").textContent = "Already have an account?";
        document.getElementById("switchAuthBtn").textContent = "Log in";
    } else {
        authTitle.textContent = "Welcome back!";
        authDescription.textContent = "Log in to continue your reading journey.";
        authSubmit.textContent = "Log in";
        usernameGroup.classList.add("hidden");
        usernameInput.required = false;
        document.getElementById("switchText").textContent = "Don't have an account?";
        document.getElementById("switchAuthBtn").textContent = "Sign up";
    }

    authModal.classList.remove("hidden");
}

function closeAuthModal() {
    authModal.classList.add("hidden");
}

loginNavBtn.addEventListener("click", () => openAuthModal("login"));
signupNavBtn.addEventListener("click", () => openAuthModal("signup"));

document.getElementById("closeModal").addEventListener("click", closeAuthModal);

authModal.addEventListener("click", event => {
    if (event.target === authModal) {
        closeAuthModal();
    }
});

document.getElementById("switchAuthBtn").addEventListener("click", () => {
    openAuthModal(authMode === "login" ? "signup" : "login");
});

// Register or login using the backend
authForm.addEventListener("submit", async event => {
    event.preventDefault();

    const userData = {
        email: emailInput.value.trim(),
        password: passwordInput.value
    };

    if (authMode === "signup") {
        userData.username = usernameInput.value.trim();
    }

    const endpoint = authMode === "signup" ? "register" : "login";

    try {
        authSubmit.disabled = true;
        authSubmit.textContent = "Please wait...";

        const response = await fetch(`${API_URL}/auth/${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify(userData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Authentication failed.");
        }

        showToast(result.message);

        if (authMode === "signup") {
            // After registration, open login form
            openAuthModal("login");
            emailInput.value = userData.email;
            authMessage.textContent = "Account created! Now log in.";
        } else {
            closeAuthModal();
            updateNavigation(true);
            await loadShelf();
        }

    } catch (error) {
        authMessage.textContent = error.message;
    } finally {
        authSubmit.disabled = false;
        authSubmit.textContent = authMode === "signup" ? "Create account" : "Log in";
    }
});

// Change navigation buttons after login/logout
function updateNavigation(isLoggedIn) {
    loginNavBtn.classList.toggle("hidden", isLoggedIn);
    signupNavBtn.classList.toggle("hidden", isLoggedIn);
    logoutBtn.classList.toggle("hidden", !isLoggedIn);
}

// Load the logged-in user's shelf
async function loadShelf() {
    try {
        const response = await fetch(`${API_URL}/shelf`, {
            credentials: "include"
        });

        if (response.status === 401) {
            currentShelf = [];
            shelfContainer.innerHTML =
                `<p class="empty-message">Log in to see your personal reading shelf.</p>`;
            updateNavigation(false);
            return;
        }

        const shelf = await response.json();

        if (!response.ok) {
            throw new Error(shelf.message || "Could not load your shelf.");
        }

        currentShelf = shelf;
        updateNavigation(true);
        displayShelf();

    } catch (error) {
        shelfContainer.innerHTML =
            `<p class="empty-message">Could not load your shelf. Check your connection.</p>`;
        console.error("Shelf error:", error);
    }
}

// Display books saved on the user's shelf
function displayShelf() {
    const booksToShow = selectedShelfStatus === "All"
        ? currentShelf
        : currentShelf.filter(book => book.status === selectedShelfStatus);

    if (booksToShow.length === 0) {
        shelfContainer.innerHTML =
            `<p class="empty-message">No books in this section yet. Add a book from Explore!</p>`;
        return;
    }

    shelfContainer.innerHTML = booksToShow.map((book, index) => `
        <article class="book-card">
            <div class="cover cover-${(index % 4) + 1}">
                <h3>${escapeHTML(book.title)}</h3>
            </div>

            <div class="book-info">
                <h3>${escapeHTML(book.title)}</h3>
                <p class="author">by ${escapeHTML(book.author)}</p>
                <p class="genre">${escapeHTML(book.genre || "General")}</p>

                <label class="eyebrow" for="status-${book.shelf_id}">READING STATUS</label>
                <select class="status-select" id="status-${book.shelf_id}"
                    data-shelf-id="${book.shelf_id}">
                    <option value="Want to Read" ${book.status === "Want to Read" ? "selected" : ""}>Want to Read</option>
                    <option value="Reading" ${book.status === "Reading" ? "selected" : ""}>Reading</option>
                    <option value="Read" ${book.status === "Read" ? "selected" : ""}>Read</option>
                </select>

                <button class="remove-button" data-shelf-id="${book.shelf_id}">
                    Remove from shelf
                </button>
            </div>
        </article>
    `).join("");
}

// Add a book to the logged-in user's shelf
booksContainer.addEventListener("click", async event => {
    const button = event.target.closest(".add-book-btn");

    if (!button) return;

    const bookId = Number(button.dataset.bookId);

    try {
        const response = await fetch(`${API_URL}/shelf`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                book_id: bookId,
                status: "Want to Read"
            })
        });

        const result = await response.json();

        if (!response.ok) {
            if (response.status === 401) {
                showToast("Please log in before adding books.");
                openAuthModal("login");
                return;
            }

            throw new Error(result.message || "Could not add book.");
        }

        showToast("Book added to your shelf!");
        await loadShelf();

    } catch (error) {
        showToast(error.message);
    }
});

// Change a book's reading status
shelfContainer.addEventListener("change", async event => {
    const select = event.target.closest(".status-select");

    if (!select) return;

    const shelfId = select.dataset.shelfId;

    try {
        const response = await fetch(`${API_URL}/shelf/${shelfId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "include",
            body: JSON.stringify({
                status: select.value
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not update status.");
        }

        showToast("Reading status updated!");
        await loadShelf();

    } catch (error) {
        showToast(error.message);
    }
});

// Remove a book from the shelf
shelfContainer.addEventListener("click", async event => {
    const button = event.target.closest(".remove-button");

    if (!button) return;

    const shelfId = button.dataset.shelfId;

    if (!confirm("Are you sure you want to remove this book from your shelf?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/shelf/${shelfId}`, {
            method: "DELETE",
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not remove book.");
        }

        showToast("Book removed from your shelf.");
        await loadShelf();

    } catch (error) {
        showToast(error.message);
    }
});

// Filter shelf using the tabs
document.querySelectorAll(".shelf-tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll(".shelf-tab").forEach(item => {
            item.classList.remove("active");
        });

        tab.classList.add("active");
        selectedShelfStatus = tab.dataset.status;
        displayShelf();
    });
});

// Log out
logoutBtn.addEventListener("click", async () => {
    try {
        const response = await fetch(`${API_URL}/auth/logout`, {
            method: "POST",
            credentials: "include"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Logout failed.");
        }

        currentShelf = [];
        updateNavigation(false);
        shelfContainer.innerHTML =
            `<p class="empty-message">Log in to see your personal reading shelf.</p>`;

        showToast("You have logged out successfully.");

    } catch (error) {
        showToast(error.message);
    }
});

// Mobile navigation menu
document.getElementById("menuToggle").addEventListener("click", () => {
    document.querySelector(".nav-links").classList.toggle("open");
});

// Close mobile menu after selecting a link
document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelector(".nav-links").classList.remove("open");
    });
});

// Initial page loading
loadBooks();
loadShelf();
