// ============================================================
// FIZZA COLLECTION — script.js
// Firebase + Full E-commerce Logic
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// ===== FIREBASE CONFIG =====
const firebaseConfig = {
  apiKey: "AIzaSyAalAeem3canyfoGDJI0vuot9-REHEZLUA",
  authDomain: "fizzacollection.firebaseapp.com",
  projectId: "fizzacollection",
  storageBucket: "fizzacollection.firebasestorage.app",
  messagingSenderId: "766834103618",
  appId: "1:766834103618:web:8abf4a5cf410fb3894e4db"
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);
const gProvider = new GoogleAuthProvider();

// ===== GLOBAL STATE =====
let currentUser   = null;
let cart          = JSON.parse(localStorage.getItem('fizza_cart') || '[]');
let wishlist      = JSON.parse(localStorage.getItem('fizza_wish') || '[]');
let allProducts   = [];
let activeFilters = { categories: [], sizes: [], colors: [], maxPrice: 15000 };
let currentProductId = null;
let currentReviewStars = 5;
let heroIndex    = 0;
let heroTimer    = null;
let promoDiscount = 0;
const PROMCODES  = { FIZZA10: 10, FIZZA40: 40, FIZZA20: 20 };

// ===== SEED PRODUCTS (used if Firestore is empty) =====
const SEED_PRODUCTS = [
  { name:"Rosé Lawn Suit", price:3200, category:"Women Wear", color:"Beige", sizes:["S","M","L","XL"], rating:4.8, reviews:124, badge:"New", discount:0, fabric:"Lawn", style:"3-Piece", description:"Elegant lawn suit with intricate embroidery on the neckline. Perfect for summer daywear or casual outings. Comes with matching dupatta and pants.", images:["https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80","https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80","https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&q=80"] },
  { name:"Pearl Chiffon Formal", price:8500, category:"Formal", color:"White", sizes:["S","M","L"], rating:4.9, reviews:87, badge:"New", discount:0, fabric:"Chiffon", style:"2-Piece", description:"Sophisticated chiffon formal suit adorned with pearl embellishments. Ideal for office wear or semi-formal events.", images:["https://images.unsplash.com/photo-1550614000-4895a10e1bfd?w=600&q=80","https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80","https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=80"] },
  { name:"Crimson Party Gown", price:12500, category:"Party Wear", color:"Red", sizes:["S","M","L","XL"], rating:5.0, reviews:56, badge:"Sale", discount:15, fabric:"Net", style:"Maxi", description:"Stunning crimson gown with heavy embroidery and zari work. Made with premium net fabric, perfect for weddings and formal gatherings.", images:["https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?w=600&q=80","https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600&q=80","https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&q=80"] },
  { name:"Denim Kurta Co-ord", price:2800, category:"Casual", color:"Blue", sizes:["M","L","XL"], rating:4.5, reviews:210, badge:"", discount:0, fabric:"Denim", style:"Co-ord", description:"Trendy denim kurta with matching straight pants. A modern take on the classic kurta style for everyday wear.", images:["https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80","https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=600&q=80"] },
  { name:"Midnight Velvet Suit", price:9800, category:"Party Wear", color:"Purple", sizes:["S","M","L"], rating:4.7, reviews:43, badge:"New", discount:10, fabric:"Velvet", style:"3-Piece", description:"Luxurious midnight velvet suit with gold thread embroidery. The epitome of festive fashion.", images:["https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=600&q=80","https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?w=600&q=80","https://images.unsplash.com/photo-1550614000-4895a10e1bfd?w=600&q=80"] },
  { name:"Sage Linen Kurta", price:1850, category:"Casual", color:"Green", sizes:["S","M","L","XL"], rating:4.3, reviews:178, badge:"", discount:0, fabric:"Linen", style:"Kurta", description:"Breezy linen kurta in sage green. Minimalist design with hand-block print detailing — your perfect summer companion.", images:["https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=80","https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80","https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600&q=80"] },
  { name:"Gold Organza Lehnga", price:18500, category:"Party Wear", color:"Gold", sizes:["S","M","L","XL"], rating:5.0, reviews:32, badge:"New", discount:0, fabric:"Organza", style:"Lehnga", description:"Show-stopping gold organza lehnga with intricate hand embroidery. Includes choli and dupatta. A bridal dream.", images:["https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80","https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?w=600&q=80","https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&q=80"] },
  { name:"Autumn Khaddar Set", price:4200, category:"Seasonal", color:"Beige", sizes:["M","L","XL"], rating:4.6, reviews:95, badge:"Sale", discount:20, fabric:"Khaddar", style:"3-Piece", description:"Warm khaddar suit for the autumn season. Features printed dupatta and embroidered borders.", images:["https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600&q=80","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80","https://images.unsplash.com/photo-1550614000-4895a10e1bfd?w=600&q=80"] },
  { name:"Classic Black Abaya", price:5500, category:"Women Wear", color:"Black", sizes:["S","M","L","XL"], rating:4.8, reviews:312, badge:"", discount:0, fabric:"Crepe", style:"Abaya", description:"Timeless black abaya in premium crepe fabric with subtle pearl buttons. A wardrobe essential.", images:["https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&q=80","https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=600&q=80","https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80"] },
  { name:"Sky Blue Summer Suit", price:2400, category:"Seasonal", color:"Blue", sizes:["S","M","L"], rating:4.4, reviews:67, badge:"New", discount:0, fabric:"Cotton", style:"2-Piece", description:"Light cotton suit in sky blue for the summer season. Printed fabric with embroidered neckline.", images:["https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&q=80","https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=80","https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80"] },
  { name:"Rose Silk Evening Dress", price:14200, category:"Formal", color:"Beige", sizes:["S","M","L"], rating:4.9, reviews:28, badge:"New", discount:0, fabric:"Silk", style:"Maxi", description:"Romantic rose silk maxi dress with a cinched waist. Ideal for formal dinners and evening events.", images:["https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=80","https://images.unsplash.com/photo-1550614000-4895a10e1bfd?w=600&q=80","https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?w=600&q=80"] },
  { name:"Street Style Hoodie Set", price:3600, category:"Casual", color:"Black", sizes:["M","L","XL"], rating:4.2, reviews:145, badge:"Sale", discount:25, fabric:"Fleece", style:"Set", description:"Cozy fleece hoodie and jogger set in classic black. Street-style meets comfort for daily wear.", images:["https://images.unsplash.com/photo-1485462537746-965f33f7f6a7?w=600&q=80","https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80","https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80"] }
];

// ===== INIT =====
document.addEventListener('DOMContentLoaded', async () => {
  setupHero();
  updateBadges();
  await loadProducts();
  renderFeaturedGrid();
  setupAuthListener();
  showPage('home');
});

// ===== AUTH =====
function setupAuthListener() {
  onAuthStateChanged(auth, user => {
    currentUser = user;
    const btn = document.getElementById('authBtn');
    if (user) {
      btn.innerHTML = `<i class="fa fa-user-check"></i>`;
      btn.title = user.displayName || user.email;
      btn.onclick = () => logoutUser();
      syncUserData();
    } else {
      btn.innerHTML = `<i class="fa fa-user"></i>`;
      btn.onclick = () => openModal('authModal');
    }
  });
}

window.loginUser = async () => {
  const email = document.getElementById('loginEmail').value;
  const pass  = document.getElementById('loginPassword').value;
  if (!email || !pass) return showToast('Please fill in all fields');
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    closeModal('authModal');
    showToast('Welcome back! ✨');
  } catch(e) { showToast('Login failed: ' + e.message.replace('Firebase: ','').split('(')[0]); }
};

window.registerUser = async () => {
  const name  = document.getElementById('signupName').value;
  const email = document.getElementById('signupEmail').value;
  const pass  = document.getElementById('signupPassword').value;
  if (!name || !email || !pass) return showToast('Please fill in all fields');
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    await setDoc(doc(db, 'users', cred.user.uid), { name, email, wishlist: [], orders: [], createdAt: serverTimestamp() });
    closeModal('authModal');
    showToast(`Welcome, ${name}! 🎉`);
  } catch(e) { showToast('Signup failed: ' + e.message.replace('Firebase: ','').split('(')[0]); }
};

window.googleSignIn = async () => {
  try {
    const result = await signInWithPopup(auth, gProvider);
    const u = result.user;
    const ref = doc(db, 'users', u.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { name: u.displayName, email: u.email, wishlist: [], orders: [], createdAt: serverTimestamp() });
    }
    closeModal('authModal');
    showToast(`Welcome, ${u.displayName}! ✨`);
  } catch(e) { showToast('Google sign-in failed. ' + (e.message || '')); }
};

window.logoutUser = async () => {
  await signOut(auth);
  showToast('You have been logged out.');
};

async function syncUserData() {
  if (!currentUser) return;
  try {
    const snap = await getDoc(doc(db, 'users', currentUser.uid));
    if (snap.exists()) {
      const data = snap.data();
      if (data.wishlist && data.wishlist.length) {
        wishlist = data.wishlist;
        localStorage.setItem('fizza_wish', JSON.stringify(wishlist));
        updateBadges();
      }
    }
  } catch(e) {}
}

async function saveUserData() {
  if (!currentUser) return;
  try {
    await updateDoc(doc(db, 'users', currentUser.uid), { wishlist });
  } catch(e) {}
}

// ===== PRODUCTS =====
async function loadProducts() {
  try {
    const snap = await getDocs(collection(db, 'products'));
    if (!snap.empty) {
      allProducts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } else {
      // Seed products into Firestore
      for (const p of SEED_PRODUCTS) {
        const ref = await addDoc(collection(db, 'products'), { ...p, createdAt: serverTimestamp() });
        allProducts.push({ id: ref.id, ...p });
      }
    }
  } catch(e) {
    // Firestore unavailable — use seed data locally
    allProducts = SEED_PRODUCTS.map((p, i) => ({ id: 'local_' + i, ...p }));
  }
}

function getEffectivePrice(p) {
  if (p.discount && p.discount > 0) return Math.round(p.price * (1 - p.discount / 100));
  return p.price;
}

function renderProductCard(p, container) {
  const eff = getEffectivePrice(p);
  const inWish = wishlist.includes(p.id);
  const card = document.createElement('div');
  card.className = 'product-card';
  card.innerHTML = `
    <div class="pc-img">
      <img src="${p.images[0]}" alt="${p.name}" loading="lazy" />
      <div class="pc-badges">
        ${p.badge === 'New' ? '<span class="badge-tag badge-new">New</span>' : ''}
        ${p.badge === 'Sale' ? '<span class="badge-tag badge-sale">Sale</span>' : ''}
      </div>
      <button class="pc-wish ${inWish ? 'active' : ''}" onclick="toggleWish(event,'${p.id}')"><i class="fa fa-heart"></i></button>
    </div>
    <div class="pc-body">
      <p class="pc-cat">${p.category}</p>
      <h3 class="pc-name" onclick="openProduct('${p.id}')">${p.name}</h3>
      <div class="pc-rating">${'★'.repeat(Math.floor(p.rating))}${'☆'.repeat(5-Math.floor(p.rating))} <span>(${p.reviews})</span></div>
      <p class="pc-price">Rs. ${eff.toLocaleString()}${p.discount ? `<span class="old-price">Rs. ${p.price.toLocaleString()}</span>` : ''}</p>
    </div>
    <div class="pc-actions">
      <button class="pc-add-btn" onclick="quickAddToCart('${p.id}')">Add to Cart</button>
    </div>
  `;
  container.appendChild(card);
}

function renderFeaturedGrid() {
  const grid = document.getElementById('featuredGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const featured = allProducts.filter(p => p.badge).slice(0, 8);
  featured.forEach(p => renderProductCard(p, grid));
}

window.openProduct = (id) => {
  const p = allProducts.find(pr => pr.id === id);
  if (!p) return;
  currentProductId = id;
  document.getElementById('detailBreadcrumb').textContent = p.name;
  document.getElementById('detailName').textContent = p.name;
  const eff = getEffectivePrice(p);
  document.getElementById('detailPrice').innerHTML = `Rs. ${eff.toLocaleString()}${p.discount ? `<span class="old-price">Rs. ${p.price.toLocaleString()}</span>` : ''}`;
  document.getElementById('detailDesc').textContent = p.description;
  document.getElementById('detailRating').innerHTML = `${'★'.repeat(Math.floor(p.rating))}${'☆'.repeat(5-Math.floor(p.rating))} <strong>${p.rating}</strong> (${p.reviews} reviews)`;
  document.getElementById('detailMeta').innerHTML = `<div><span>Fabric: </span><strong>${p.fabric}</strong></div><div><span>Style: </span><strong>${p.style}</strong></div><div><span>Color: </span><strong>${p.color}</strong></div><div><span>Category: </span><strong>${p.category}</strong></div>`;
  const badges = document.getElementById('detailBadges');
  badges.innerHTML = '';
  if (p.badge) badges.innerHTML = `<span class="badge-tag badge-${p.badge.toLowerCase()}">${p.badge}</span>`;

  // Images
  const mainImg = document.getElementById('detailMainImg');
  mainImg.src = p.images[0];
  const thumbs = document.getElementById('detailThumbs');
  thumbs.innerHTML = '';
  p.images.forEach((img, i) => {
    const t = document.createElement('div');
    t.className = 'detail-thumb' + (i === 0 ? ' active' : '');
    t.innerHTML = `<img src="${img}" alt="${p.name}" />`;
    t.onclick = () => {
      mainImg.src = img;
      document.querySelectorAll('.detail-thumb').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
    };
    thumbs.appendChild(t);
  });

  // Sizes
  const sizeBtns = document.getElementById('detailSizeBtns');
  sizeBtns.innerHTML = '';
  p.sizes.forEach(s => {
    const b = document.createElement('button');
    b.className = 'size-btn';
    b.textContent = s;
    b.onclick = () => {
      document.querySelectorAll('#detailSizeBtns .size-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
    };
    sizeBtns.appendChild(b);
  });

  // Wish btn
  const wishBtn = document.getElementById('detailWishBtn');
  wishBtn.classList.toggle('active', wishlist.includes(p.id));

  loadReviews(id);
  showPage('detail');
  window.scrollTo(0, 0);
};

window.addToCartFromDetail = () => {
  const p = allProducts.find(pr => pr.id === currentProductId);
  if (!p) return;
  const activeSize = document.querySelector('#detailSizeBtns .size-btn.active');
  const size = activeSize ? activeSize.textContent : p.sizes[0];
  addItemToCart(p, size);
};

window.toggleWishFromDetail = () => {
  toggleWish(null, currentProductId);
  const wishBtn = document.getElementById('detailWishBtn');
  wishBtn.classList.toggle('active', wishlist.includes(currentProductId));
};

window.quickAddToCart = (id) => {
  const p = allProducts.find(pr => pr.id === id);
  if (!p) return;
  addItemToCart(p, p.sizes[0]);
};

// ===== CART =====
function addItemToCart(p, size) {
  const eff = getEffectivePrice(p);
  const existing = cart.find(i => i.id === p.id && i.size === size);
  if (existing) { existing.qty++; }
  else { cart.push({ id: p.id, name: p.name, price: eff, image: p.images[0], size, qty: 1 }); }
  saveCart();
  showToast(`${p.name} added to cart 🛍️`);
  updateBadges();
}

function saveCart() {
  localStorage.setItem('fizza_cart', JSON.stringify(cart));
  if (currentUser) {
    setDoc(doc(db, 'cart', currentUser.uid), { items: cart, updatedAt: serverTimestamp() }).catch(() => {});
  }
}

function renderCart() {
  const layout = document.getElementById('cartLayout');
  const empty  = document.getElementById('emptyCart');
  if (!cart.length) {
    layout.classList.add('hidden');
    empty.classList.remove('hidden');
    return;
  }
  layout.classList.remove('hidden');
  empty.classList.add('hidden');

  const itemsEl = document.getElementById('cartItems');
  itemsEl.innerHTML = '';
  cart.forEach((item, idx) => {
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML = `
      <img src="${item.image}" alt="${item.name}" />
      <div class="ci-info">
        <h4>${item.name}</h4>
        <p>Size: ${item.size}</p>
        <div class="ci-bottom">
          <div class="qty-ctrl">
            <button class="qty-btn" onclick="changeQty(${idx},-1)">−</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" onclick="changeQty(${idx},1)">+</button>
          </div>
          <span class="ci-price">Rs. ${(item.price * item.qty).toLocaleString()}</span>
        </div>
        <span class="ci-remove" onclick="removeCartItem(${idx})">Remove</span>
      </div>
    `;
    itemsEl.appendChild(el);
  });

  const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const delivery = subtotal >= 2500 ? 0 : 200;
  const total    = subtotal + delivery;
  document.getElementById('cartSummary').innerHTML = `
    <h3>Order Summary</h3>
    <div class="summary-row"><span>Subtotal (${cart.length} items)</span><span>Rs. ${subtotal.toLocaleString()}</span></div>
    <div class="summary-row"><span>Delivery</span><span>${delivery === 0 ? '<span style="color:var(--gold)">Free</span>' : 'Rs. '+delivery}</span></div>
    <div class="summary-row total"><span>Total</span><span>Rs. ${total.toLocaleString()}</span></div>
    <button class="btn-primary w-full" style="margin-top:1.25rem" onclick="showPage('checkout')">Proceed to Checkout</button>
    <button class="btn-outline w-full" style="margin-top:.5rem" onclick="showPage('products')">Continue Shopping</button>
  `;
}

window.changeQty = (idx, delta) => {
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  saveCart(); updateBadges(); renderCart();
};
window.removeCartItem = (idx) => {
  cart.splice(idx, 1);
  saveCart(); updateBadges(); renderCart();
};

// ===== WISHLIST =====
window.toggleWish = (e, id) => {
  if (e) e.stopPropagation();
  if (wishlist.includes(id)) {
    wishlist = wishlist.filter(x => x !== id);
    showToast('Removed from wishlist');
  } else {
    wishlist.push(id);
    showToast('Added to wishlist ❤️');
  }
  localStorage.setItem('fizza_wish', JSON.stringify(wishlist));
  saveUserData();
  updateBadges();
  document.querySelectorAll('.pc-wish').forEach(btn => {
    const btnId = btn.getAttribute('onclick').match(/'([^']+)'/)?.[1];
    if (btnId === id) btn.classList.toggle('active', wishlist.includes(id));
  });
};

function renderWishlist() {
  const grid  = document.getElementById('wishlistGrid');
  const empty = document.getElementById('emptyWish');
  grid.innerHTML = '';
  const items = allProducts.filter(p => wishlist.includes(p.id));
  if (!items.length) {
    grid.classList.add('hidden');
    empty.classList.remove('hidden');
    return;
  }
  grid.classList.remove('hidden');
  empty.classList.add('hidden');
  items.forEach(p => renderProductCard(p, grid));
}

// ===== CHECKOUT =====
function renderCheckout() {
  if (!cart.length) { showPage('cart'); return; }
  const subtotal  = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const delivery  = subtotal >= 2500 ? 0 : 200;
  const discount  = Math.round(subtotal * promoDiscount / 100);
  const total     = subtotal + delivery - discount;

  const sum = document.getElementById('checkoutSummary');
  sum.innerHTML = `<h3>Order Summary</h3>`;
  cart.forEach(item => {
    sum.innerHTML += `
      <div class="ck-item">
        <img src="${item.image}" alt="${item.name}" />
        <div class="ck-item-info"><h5>${item.name}</h5><p>Size: ${item.size} · Qty: ${item.qty}</p></div>
        <span class="ck-item-price">Rs. ${(item.price*item.qty).toLocaleString()}</span>
      </div>`;
  });
  sum.innerHTML += `
    <div style="border-top:1px solid #f0e8e0;padding-top:.75rem;margin-top:.5rem">
      <div class="summary-row"><span>Subtotal</span><span>Rs. ${subtotal.toLocaleString()}</span></div>
      <div class="summary-row"><span>Delivery</span><span>${delivery === 0 ? 'Free' : 'Rs. '+delivery}</span></div>
      ${discount ? `<div class="summary-row" style="color:var(--gold)"><span>Promo Discount</span><span>- Rs. ${discount.toLocaleString()}</span></div>` : ''}
      <div class="summary-row total"><span>Total</span><span>Rs. ${total.toLocaleString()}</span></div>
    </div>`;
}

window.applyPromo = () => {
  const code = document.getElementById('promoInput').value.trim().toUpperCase();
  const msg  = document.getElementById('promoMsg');
  if (PROMCODES[code]) {
    promoDiscount = PROMCODES[code];
    msg.textContent = `✓ Promo code applied! ${promoDiscount}% off`;
    msg.style.color = 'var(--gold)';
    renderCheckout();
  } else {
    msg.textContent = '✗ Invalid promo code';
    msg.style.color = 'var(--dusty-rose)';
  }
};

window.placeOrder = async () => {
  const name    = document.getElementById('ckName').value;
  const phone   = document.getElementById('ckPhone').value;
  const email   = document.getElementById('ckEmail').value;
  const address = document.getElementById('ckAddress').value;
  const city    = document.getElementById('ckCity').value;
  if (!name || !phone || !address || !city) return showToast('Please fill all delivery details');

  const payment = document.querySelector('input[name="payment"]:checked')?.value || 'cod';
  const subtotal = cart.reduce((a, i) => a + i.price * i.qty, 0);
  const delivery = subtotal >= 2500 ? 0 : 200;
  const discount = Math.round(subtotal * promoDiscount / 100);
  const total    = subtotal + delivery - discount;

  const orderData = {
    userId: currentUser?.uid || 'guest',
    customer: { name, phone, email, address, city },
    items: cart,
    subtotal, delivery, discount, total,
    payment, status: 'pending',
    createdAt: serverTimestamp()
  };

  try {
    const ref = await addDoc(collection(db, 'orders'), orderData);
    document.getElementById('successOrderId').textContent = `Order ID: ${ref.id}`;
  } catch(e) {
    document.getElementById('successOrderId').textContent = `Order ID: FC${Date.now()}`;
  }

  cart = [];
  saveCart();
  updateBadges();
  promoDiscount = 0;
  showPage('success');
};

// ===== FILTERS =====
window.applyFilters = () => {
  const catChecks = document.querySelectorAll('.filter-group input[type=checkbox]:checked');
  activeFilters.categories = Array.from(catChecks).map(c => c.value);

  const sort = document.getElementById('sortSelect').value;
  let result = [...allProducts];

  if (activeFilters.categories.length) result = result.filter(p => activeFilters.categories.includes(p.category));
  if (activeFilters.sizes.length) result = result.filter(p => p.sizes.some(s => activeFilters.sizes.includes(s)));
  if (activeFilters.colors.length) result = result.filter(p => activeFilters.colors.includes(p.color));
  result = result.filter(p => getEffectivePrice(p) <= activeFilters.maxPrice);

  if (sort === 'price-asc') result.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
  else if (sort === 'price-desc') result.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
  else if (sort === 'popular') result.sort((a, b) => b.reviews - a.reviews);

  const grid = document.getElementById('productsGrid');
  const none = document.getElementById('noProducts');
  grid.innerHTML = '';
  if (!result.length) { none.classList.remove('hidden'); }
  else { none.classList.add('hidden'); result.forEach(p => renderProductCard(p, grid)); }
  document.getElementById('resultCount').textContent = `${result.length} product${result.length !== 1 ? 's' : ''}`;
};

window.clearFilters = () => {
  document.querySelectorAll('.filter-group input[type=checkbox]').forEach(c => c.checked = false);
  document.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
  const pr = document.getElementById('priceRange');
  if (pr) { pr.value = 15000; updatePriceLabel(15000); }
  activeFilters = { categories: [], sizes: [], colors: [], maxPrice: 15000 };
  document.getElementById('sortSelect').value = 'latest';
  applyFilters();
};

window.toggleSize = (btn, size) => {
  btn.classList.toggle('active');
  if (btn.classList.contains('active')) activeFilters.sizes.push(size);
  else activeFilters.sizes = activeFilters.sizes.filter(s => s !== size);
  applyFilters();
};

window.toggleColor = (btn, color) => {
  document.querySelectorAll('.filters-sidebar .swatch').forEach(s => s.classList.remove('active'));
  if (!activeFilters.colors.includes(color)) {
    btn.classList.add('active');
    activeFilters.colors = [color];
  } else {
    activeFilters.colors = [];
  }
  applyFilters();
};

window.updatePriceLabel = (val) => {
  activeFilters.maxPrice = parseInt(val);
  const lbl = document.getElementById('priceLabel');
  if (lbl) lbl.textContent = 'Rs. ' + parseInt(val).toLocaleString();
};

window.filterCategory = (cat) => {
  showPage('products');
  document.getElementById('productsPageTitle').textContent = cat;
  document.querySelectorAll('.filter-group input[type=checkbox]').forEach(c => {
    c.checked = c.value === cat;
  });
  activeFilters.categories = [cat];
  applyFilters();
};

window.toggleFilterSidebar = () => {
  document.getElementById('filtersSidebar').classList.toggle('open');
};

// ===== SEARCH =====
window.openSearch = () => {
  document.getElementById('searchOverlay').classList.remove('hidden');
  document.getElementById('searchInput').focus();
};
window.closeSearch = () => {
  document.getElementById('searchOverlay').classList.add('hidden');
  document.getElementById('searchInput').value = '';
  document.getElementById('searchResults').innerHTML = '';
};
window.handleSearch = (val) => {
  const res = document.getElementById('searchResults');
  res.innerHTML = '';
  if (!val.trim()) return;
  const matches = allProducts.filter(p => p.name.toLowerCase().includes(val.toLowerCase()) || p.category.toLowerCase().includes(val.toLowerCase()));
  matches.slice(0, 6).forEach(p => {
    const item = document.createElement('div');
    item.className = 'search-result-item';
    item.innerHTML = `<img src="${p.images[0]}" alt="${p.name}" /><div class="sri-info"><h4>${p.name}</h4><p>Rs. ${getEffectivePrice(p).toLocaleString()} · ${p.category}</p></div>`;
    item.onclick = () => { closeSearch(); openProduct(p.id); };
    res.appendChild(item);
  });
  if (!matches.length) res.innerHTML = '<p style="color:var(--soft);font-size:.9rem">No products found.</p>';
};

// ===== REVIEWS =====
async function loadReviews(productId) {
  const list = document.getElementById('reviewsList');
  list.innerHTML = '';
  try {
    const q = query(collection(db, `products/${productId}/reviews`), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    if (snap.empty) {
      list.innerHTML = '<p style="color:var(--soft)">No reviews yet. Be the first!</p>';
      return;
    }
    snap.docs.forEach(d => {
      const r = d.data();
      const card = document.createElement('div');
      card.className = 'review-card';
      card.innerHTML = `<div class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</div><p>"${r.text}"</p><div class="reviewer"><strong>${r.name}</strong><span>${r.date || ''}</span></div>`;
      list.appendChild(card);
    });
  } catch(e) {
    // Show mock reviews
    const mocks = [
      { stars:5, text:'Absolutely love this piece! Quality is exceptional.', name:'Ayesha K.', date:'March 2025' },
      { stars:4, text:'Great fit and beautiful fabric. Delivery was quick.', name:'Sara M.', date:'Feb 2025' }
    ];
    mocks.forEach(r => {
      const card = document.createElement('div');
      card.className = 'review-card';
      card.innerHTML = `<div class="stars">${'★'.repeat(r.stars)}${'☆'.repeat(5-r.stars)}</div><p>"${r.text}"</p><div class="reviewer"><strong>${r.name}</strong><span>${r.date}</span></div>`;
      list.appendChild(card);
    });
  }
}

window.setReviewStar = (n) => {
  currentReviewStars = n;
  document.querySelectorAll('#starInput span').forEach((s, i) => {
    s.classList.toggle('active', i < n);
  });
};

window.submitReview = async () => {
  if (!currentUser) return showToast('Please login to submit a review');
  const name = document.getElementById('reviewerName').value;
  const text = document.getElementById('reviewText').value;
  if (!name || !text) return showToast('Please fill in your name and review');
  const now = new Date().toLocaleDateString('en-GB', { month:'short', year:'numeric' });
  try {
    await addDoc(collection(db, `products/${currentProductId}/reviews`), {
      name, text, stars: currentReviewStars, date: now,
      userId: currentUser.uid, createdAt: serverTimestamp()
    });
    showToast('Review submitted! Thank you 💖');
    document.getElementById('reviewerName').value = '';
    document.getElementById('reviewText').value = '';
    loadReviews(currentProductId);
  } catch(e) { showToast('Failed to submit review. Try again.'); }
};

// ===== ADMIN =====
window.showAdminPanel = () => { showPage('admin'); renderAdminProducts(); renderAdminOrders(); };

function renderAdminProducts() {
  const list = document.getElementById('adminProductList');
  document.getElementById('adminProductCount').textContent = allProducts.length;
  list.innerHTML = '';
  allProducts.forEach(p => {
    const row = document.createElement('div');
    row.className = 'admin-product-row';
    row.innerHTML = `
      <img src="${p.images[0]}" alt="${p.name}" />
      <div class="apr-info"><strong>${p.name}</strong><span>Rs. ${p.price.toLocaleString()} · ${p.category}</span></div>
      <button onclick="adminDeleteProduct('${p.id}')">Delete</button>
    `;
    list.appendChild(row);
  });
}

async function renderAdminOrders() {
  const list = document.getElementById('adminOrderList');
  list.innerHTML = '<p style="color:var(--soft);font-size:.9rem">Loading orders…</p>';
  try {
    const snap = await getDocs(collection(db, 'orders'));
    list.innerHTML = '';
    if (snap.empty) { list.innerHTML = '<p style="color:var(--soft)">No orders yet.</p>'; return; }
    snap.docs.forEach(d => {
      const o = d.data();
      const row = document.createElement('div');
      row.className = 'order-row';
      row.innerHTML = `
        <div class="or-header">
          <strong>${o.customer?.name || 'Guest'} — ${o.customer?.city || ''}</strong>
          <span class="order-status status-${o.status || 'pending'}">${o.status || 'Pending'}</span>
        </div>
        <p style="color:var(--soft);font-size:.8rem">${o.items?.length || 0} items · Rs. ${(o.total || 0).toLocaleString()} · ${o.payment?.toUpperCase()}</p>
        <div style="margin-top:.4rem;display:flex;gap:.5rem">
          <button onclick="updateOrderStatus('${d.id}','confirmed')" style="font-size:.75rem;color:var(--gold);text-transform:uppercase;letter-spacing:.04em">Confirm</button>
        </div>
      `;
      list.appendChild(row);
    });
  } catch(e) { list.innerHTML = '<p style="color:var(--soft)">Could not load orders.</p>'; }
}

window.adminAddProduct = async () => {
  const name  = document.getElementById('adName').value;
  const price = parseInt(document.getElementById('adPrice').value);
  const cat   = document.getElementById('adCategory').value;
  const color = document.getElementById('adColor').value;
  const image = document.getElementById('adImage').value || 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=600';
  const desc  = document.getElementById('adDesc').value;
  const sizes = Array.from(document.querySelectorAll('.adSize:checked')).map(c => c.value);
  if (!name || !price || !cat) return showToast('Please fill required fields');
  const newP = { name, price, category: cat, color, description: desc, sizes, images: [image], rating: 4.5, reviews: 0, badge: 'New', discount: 0, fabric: 'Mixed', style: 'Unisex', createdAt: serverTimestamp() };
  try {
    const ref = await addDoc(collection(db, 'products'), newP);
    allProducts.push({ id: ref.id, ...newP });
    showToast('Product added! ✓');
    renderAdminProducts();
  } catch(e) { showToast('Failed to add product.'); }
};

window.adminDeleteProduct = async (id) => {
  try {
    await deleteDoc(doc(db, 'products', id));
    allProducts = allProducts.filter(p => p.id !== id);
    showToast('Product deleted');
    renderAdminProducts();
  } catch(e) { showToast('Delete failed.'); }
};

window.updateOrderStatus = async (orderId, status) => {
  try {
    await updateDoc(doc(db, 'orders', orderId), { status });
    showToast('Order status updated');
    renderAdminOrders();
  } catch(e) {}
};

window.switchAdminTab = (tab, btn) => {
  document.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('adminProducts').classList.toggle('hidden', tab !== 'products');
  document.getElementById('adminOrders').classList.toggle('hidden', tab !== 'orders');
};

// ===== HERO SLIDER =====
function setupHero() {
  const slides = document.querySelectorAll('.hero-slide');
  const dotsEl = document.getElementById('heroDots');
  if (!slides.length) return;
  slides.forEach((_, i) => {
    const dot = document.createElement('div');
    dot.className = 'hero-dot' + (i === 0 ? ' active' : '');
    dot.onclick = () => goToSlide(i);
    dotsEl.appendChild(dot);
  });
  startHeroAuto();
}

function goToSlide(n) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots   = document.querySelectorAll('.hero-dot');
  slides[heroIndex].classList.remove('active');
  dots[heroIndex].classList.remove('active');
  heroIndex = (n + slides.length) % slides.length;
  slides[heroIndex].classList.add('active');
  dots[heroIndex].classList.add('active');
}

window.changeSlide = (dir) => { clearInterval(heroTimer); goToSlide(heroIndex + dir); startHeroAuto(); };

function startHeroAuto() {
  heroTimer = setInterval(() => goToSlide(heroIndex + 1), 5000);
}

// ===== PAGE NAVIGATION =====
window.showPage = (page) => {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  const el = document.getElementById('page-' + page);
  if (el) { el.classList.remove('hidden'); window.scrollTo(0, 0); }
  if (page === 'products') { applyFilters(); document.getElementById('productsPageTitle').textContent = 'All Collections'; }
  if (page === 'cart') renderCart();
  if (page === 'wishlist') renderWishlist();
  if (page === 'checkout') renderCheckout();
};

// ===== MODAL =====
window.openModal = (id) => { document.getElementById(id).classList.remove('hidden'); };
window.closeModal = (id) => { document.getElementById(id).classList.add('hidden'); };

window.switchTab = (tab) => {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('signupForm').classList.toggle('hidden', tab !== 'signup');
  document.getElementById('loginTab').classList.toggle('active', tab === 'login');
  document.getElementById('signupTab').classList.toggle('active', tab === 'signup');
};

// ===== MOBILE MENU =====
window.toggleMobileMenu = () => { document.getElementById('navLinks').classList.toggle('open'); };

// ===== BADGES =====
function updateBadges() {
  const cartCount = cart.reduce((a, i) => a + i.qty, 0);
  document.getElementById('cartBadge').textContent = cartCount;
  document.getElementById('wishBadge').textContent = wishlist.length;
}

// ===== TOAST =====
window.showToast = (msg) => {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
};

// Close modals on overlay click
document.addEventListener('click', e => {
  const authModal = document.getElementById('authModal');
  if (e.target === authModal) closeModal('authModal');
});
