// Get modal elements
const modal = document.getElementById('modal');
const modalImage = document.getElementById('modal-image');
const storeButton = document.getElementById('store-button');
const detailsButton = document.getElementById('details-button');
const imageView = document.getElementById('image-view');
const detailsView = document.getElementById('details-view');
const productNameElem = document.getElementById('product-name');
const productPriceElem = document.getElementById('product-price');
const productDescriptionElem = document.getElementById('product-description');

// Product data
const products = {
    "Konu Mini Krunch": {
        price: "₱59.00",
        description: "Snack smarter with Konu Mini Krunch Cereal – crispy, crunchy, and coated with rich chocolate, packed in a convenient jar to enjoy anytime, anywhere!\n\nCrunchy Cereal Bites: Satisfying texture with every bite.\n\nRich Chocolate Coating: Perfect balance of sweetness and crunch.\n\nAvailable Sizes: 150g, 240g, and 350g jars to suit your snacking needs.\n\nOn-the-Go Convenience: Resealable jar keeps snacks fresh.\n\nFun & Delicious: Perfect for sharing or enjoying solo.",
        storeUrl: "https://s.shopee.ph/3qDdtVpFT8"
    }
};

// Get all gallery images
const galleryImages = document.querySelectorAll('.gallery-image');

// Add click event to each image
galleryImages.forEach(image => {
    image.addEventListener('click', () => {
        const adClicked = localStorage.getItem('adClicked');
        if (!adClicked) {
            window.open('https://otieu.com/4/9861950', '_blank');
            localStorage.setItem('adClicked', 'true');
        } else {
            modal.style.display = 'flex';
            modalImage.src = image.src;
            modalImage.alt = image.alt;
            // Show image view, hide details view
            imageView.style.display = 'block';
            detailsView.style.display = 'none';
        }
    });
});

detailsButton.addEventListener('click', () => {
    // Get product name from the alt attribute of the modal image
    const productName = modalImage.alt;
    productNameElem.textContent = productName;
    const product = products[productName];
    if (product) {
        productPriceElem.textContent = product.price;
        productDescriptionElem.textContent = product.description;
        storeButton.style.display = 'inline-block';
        storeButton.onclick = () => {
            // Removed ad redirect from button, direct to store URL only
            window.location.href = product.storeUrl;
        };
        // Set the details image src to the modal image src
        const modalImageDetails = document.getElementById('modal-image-details');
        modalImageDetails.src = modalImage.src;
        modalImageDetails.alt = modalImage.alt;
    } else {
        productPriceElem.textContent = "";
        productDescriptionElem.textContent = "Description not available.";
        storeButton.style.display = 'none';
    }
    // Show details view, hide image view
    imageView.style.display = 'none';
    detailsView.style.display = 'block';
});

// Close modal when clicking outside the modal content
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
    }
});

// Go back buttons to close modal
document.querySelectorAll('.go-back-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
});

// Navigation dropdown toggle
document.querySelectorAll('.nav-btn').forEach(button => {
    button.addEventListener('click', () => {
        const dropdown = button.nextElementSibling;
        if (dropdown) {
            const isVisible = dropdown.style.display === 'block';
            // Hide all dropdowns
            document.querySelectorAll('.dropdown').forEach(dd => dd.style.display = 'none');
            // Toggle current dropdown
            dropdown.style.display = isVisible ? 'none' : 'block';
        }
    });
});

// Close dropdowns when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.matches('.nav-btn')) {
        document.querySelectorAll('.dropdown').forEach(dd => dd.style.display = 'none');
    }
});

// Filter gallery based on category
function filterGallery(category) {
    const galleryItems = document.querySelectorAll('.gallery-item');
    galleryItems.forEach(item => {
        const itemCategories = item.getAttribute('data-category') || '';
        if (category === 'all' || itemCategories.includes(category)) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

// Add event listeners to dropdown links
document.querySelectorAll('.dropdown a').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const dropdown = link.closest('.dropdown');
        const parentCategory = dropdown.id.replace('-dropdown', '');
        let category;
        if (link.textContent === 'All') {
            category = parentCategory;
        } else {
            category = link.textContent.toLowerCase().replace(' ', '-');
        }
        filterGallery(category);
        // Set active nav button
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        const navBtn = document.getElementById(parentCategory + '-btn');
        if (navBtn) navBtn.classList.add('active');
        // Set active dropdown link
        document.querySelectorAll('.dropdown a').forEach(a => a.classList.remove('active'));
        link.classList.add('active');
        // Keep dropdown open
    });
});

const authModal = document.getElementById('auth-modal');
const loginBtn = document.getElementById('login-btn');
const closeAuthModal = document.getElementById('close-auth-modal');
const showRegister = document.getElementById('show-register');
const showLogin = document.getElementById('show-login');
const loginView = document.getElementById('login-view');
const registerView = document.getElementById('register-view');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

if (loginBtn) {
    loginBtn.addEventListener('click', () => {
        authModal.style.display = 'flex';
        loginView.style.display = 'block';
        registerView.style.display = 'none';
    });
}

// Close auth modal
closeAuthModal.addEventListener('click', () => {
    authModal.style.display = 'none';
});

// Switch to register
showRegister.addEventListener('click', (e) => {
    e.preventDefault();
    loginView.style.display = 'none';
    registerView.style.display = 'block';
});

// Switch to login
showLogin.addEventListener('click', (e) => {
    e.preventDefault();
    loginView.style.display = 'block';
    registerView.style.display = 'none';
});

// Register form submission
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    try {
        const response = await fetch('http://localhost:3000/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        const data = await response.json();
        alert(data.message);
        if (response.ok) {
            loginView.style.display = 'block';
            registerView.style.display = 'none';
        }
    } catch (error) {
        alert('Error registering user');
    }
});

// Login form submission
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch('http://localhost:3000/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (response.ok) {
            localStorage.setItem('token', data.token);
            alert('Login successful');
            authModal.style.display = 'none';
            // Update UI for logged in user
            document.getElementById('user-greeting').textContent = 'Welcome, ' + data.username;
            document.getElementById('user-greeting').style.display = 'inline';
            loginBtn.style.display = 'none';
            const profilePicBtn = document.getElementById('profile-pic-btn');
            profilePicBtn.src = data.profilePicUrl || 'Default.PFP.jpg';
            profilePicBtn.style.display = 'inline-block';

            profilePicBtn.addEventListener('click', async () => {
                try {
                    const token = localStorage.getItem('token');
                    const response = await fetch('http://localhost:3000/profile', {
                        method: 'GET',
                        headers: {
                            'Authorization': 'Bearer ' + token
                        }
                    });
                    const profileData = await response.json();
                    if (response.ok) {
                        document.getElementById('profile-modal').style.display = 'flex';
                        document.getElementById('profile-name').value = profileData.username || '';
                        document.getElementById('profile-pic-url').value = profileData.profilePicUrl || '';
                    } else {
                        alert('Failed to load profile data');
                    }
                } catch (error) {
                    alert('Error loading profile data');
                }
            });

            // Logout button in profile modal
            document.getElementById('logout-btn').addEventListener('click', () => {
                localStorage.removeItem('token');
                loginBtn.style.display = 'inline-block';
                loginBtn.textContent = 'Login';
                document.getElementById('user-greeting').style.display = 'none';
                profilePicBtn.style.display = 'none';
                document.getElementById('profile-modal').style.display = 'none';
                // Re-add original login button event
                loginBtn.addEventListener('click', () => {
                    authModal.style.display = 'flex';
                    loginView.style.display = 'block';
                    registerView.style.display = 'none';
                });
            });

            // Save profile button
            document.getElementById('save-profile-btn').addEventListener('click', async () => {
                const newName = document.getElementById('profile-name').value;
                const newProfilePicUrl = document.getElementById('profile-pic-url').value;
                const token = localStorage.getItem('token');

                try {
            const formData = new FormData();
            formData.append('username', newName);
            if (newProfilePicUrl) {
                // The profilePicUrl is a base64 data URL, convert it to a Blob
                const resBase64 = await fetch(newProfilePicUrl);
                const blob = await resBase64.blob();
                formData.append('profilePic', blob, 'profile-pic.png');
            }
            // Password update is not handled here, can be added similarly if needed

            const res = await fetch('http://localhost:3000/profile', {
                method: 'PUT',
                headers: {
                    'Authorization': 'Bearer ' + token
                },
                body: formData
            });
            const result = await res.json();
            if (res.ok) {
                alert('Profile updated successfully');
                document.getElementById('user-greeting').textContent = 'Welcome, ' + newName;
                        profilePicBtn.src = newProfilePicUrl || 'Default.PFP.jpg';
                document.getElementById('profile-modal').style.display = 'none';
            } else {
                alert(result.message || 'Failed to update profile');
            }
                } catch (error) {
                    alert('Error updating profile');
                }
            });

            // Close profile modal
            document.getElementById('close-profile-modal').addEventListener('click', () => {
                document.getElementById('profile-modal').style.display = 'none';
            });

        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error logging in');
    }
});

// Close auth modal when clicking outside
authModal.addEventListener('click', (e) => {
    if (e.target === authModal) {
        authModal.style.display = 'none';
    }
});

// Profile picture upload
document.getElementById('profile-pic-upload').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            document.getElementById('profile-pic-url').value = e.target.result;
        };
        reader.readAsDataURL(file);
    }
});
