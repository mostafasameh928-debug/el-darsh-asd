import { initializeApp } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-app.js";
import { getDatabase, ref, push, onValue, remove, set, onDisconnect } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-database.js";

// --- بيانات Firebase (ضع بياناتك هنا) ---
const firebaseConfig = {
    iKey: "AIzaSyCUg0-aRKAsvcGMI9FZ1IqX-GGRrvILWao",
    authDomain: "myfriendschat-59aa6.firebaseapp.com",
    databaseURL: "https://myfriendschat-59aa6-default-rtdb.firebaseio.com",
    projectId: "myfriendschat-59aa6",
    storageBucket: "myfriendschat-59aa6.firebasestorage.app",
    messagingSenderId: "786760469642",
    appId: "1:786760469642:web:728fc64c0c425fc486b173",
    measurementId: "G-DBVHZ97P7T"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const chatRef = ref(db, "whatsapp_chat");
const statusRef = ref(db, "online_status");

const msgList = document.getElementById('message-list');
const nameInp = document.getElementById('user-name');
const msgInp = document.getElementById('msg-text');
const sound = document.getElementById('notification-sound');
let isInitial = true;

// --- نظام الدردشة ---
document.getElementById('send-btn').onclick = sendMessage;
msgInp.onkeypress = (e) => { if (e.key === 'Enter') sendMessage(); };

function sendMessage() {
    const name = nameInp.value.trim();
    const text = msgInp.value.trim();
    if (name && text) {
        push(chatRef, {
            name,
            text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        msgInp.value = "";
    }
}

onValue(chatRef, (snap) => {
    msgList.innerHTML = "";
    snap.forEach(child => {
        const m = child.val();
        const isMe = nameInp.value === m.name;
        msgList.innerHTML += `
            <div class="msg-bubble ${isMe ? 'my-msg' : ''}">
                ${!isMe ? `<span class="msg-name">${m.name}</span>` : ''}
                <span>${m.text}</span>
                <small style="display:block; font-size:9px; color:gray; text-align:left; margin-top:4px;">${m.time}</small>
            </div>`;
    });
    msgList.scrollTop = msgList.scrollHeight;
    if (!isInitial) sound.play().catch(() => { });
    isInitial = false;
});

// --- نظام الأصدقاء (LocalStorage) ---
const friendInp = document.getElementById('friend-search');
let friends = JSON.parse(localStorage.getItem('myFriends')) || [];

function renderFriends() {
    const list = document.getElementById('my-friends-list');
    list.innerHTML = friends.map((f, i) => `<li>
        <span><img src="https://ui-avatars.com/api/?name=${f}&background=random&size=30" class="avatar">${f}</span>
        <button onclick="removeFriend(${i})" style="border:none; background:none; color:red; cursor:pointer; font-weight:bold;">×</button>
    </li>`).join("");
}

document.getElementById('add-friend-btn').onclick = () => {
    const fName = friendInp.value.trim();
    if (fName && !friends.includes(fName)) {
        friends.push(fName);
        localStorage.setItem('myFriends', JSON.stringify(friends));
        renderFriends();
        friendInp.value = "";
    }
};

window.removeFriend = (i) => {
    friends.splice(i, 1);
    localStorage.setItem('myFriends', JSON.stringify(friends));
    renderFriends();
};
renderFriends();

// --- المتصلون والمسؤول ---
nameInp.onchange = () => {
    const name = nameInp.value.trim();
    if (name) {
        const myStat = ref(db, `online_status/${name}`);
        set(myStat, true);
        onDisconnect(myStat).remove();
    }
    document.getElementById('delete-all-btn').style.display = name === "admin123" ? "block" : "none";
};

onValue(statusRef, (snap) => {
    document.getElementById('online-users').innerHTML = snap.exists() ?
        Object.keys(snap.val()).map(u => `<li>● ${u}</li>`).join("") : "لا يوجد أحد متصل";
});

// إضافات
document.getElementById('emoji-btn').onclick = () => {
    const e = document.getElementById('emoji-picker');
    e.style.display = e.style.display === 'none' ? 'grid' : 'none';
};

window.insertEmoji = (emoji) => {
    msgInp.value += emoji;
    document.getElementById('emoji-picker').style.display = 'none';
    msgInp.focus();
};

document.getElementById('delete-all-btn').onclick = () => {
    if (confirm("هل تريد مسح جميع الرسائل نهائياً؟")) remove(chatRef);
};

document.getElementById('theme-btn').onclick = () => document.body.classList.toggle('dark-mode');
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from "https://www.gstatic.com/firebasejs/9.15.0/firebase-auth.js";

const auth = getAuth(app);
let confirmationResult;

// تفعيل ريكابتشا (الأمان)
window.recaptchaVerifier = new RecaptchaVerifier('recaptcha-container', {
    'size': 'invisible'
}, auth);

// 1. إرسال الكود
document.getElementById('send-otp').onclick = () => {
    const phoneNumber = document.getElementById('phone-number').value;
    const appVerifier = window.recaptchaVerifier;

    signInWithPhoneNumber(auth, phoneNumber, appVerifier)
        .then((result) => {
            confirmationResult = result;
            document.getElementById('otp-area').style.display = 'block';
            alert("تم إرسال كود التحقق إلى هاتفك");
        }).catch((error) => alert("خطأ: " + error.message));
};

// 2. التحقق من الكود والدخول
document.getElementById('verify-otp').onclick = () => {
    const code = document.getElementById('otp-code').value;
    confirmationResult.confirm(code).then((result) => {
        const user = result.user;
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('display-phone').innerText = user.phoneNumber;
        // حفظ الرقم لاستخدامه في الشات
        localStorage.setItem('userPhone', user.phoneNumber);
    }).catch((error) => alert("الكود خاطئ!"));
};

// تعديل دالة الإرسال لتستخدم الرقم بدلاً من الاسم
function sendMessage() {
    const phone = localStorage.getItem('userPhone');
    const text = msgInp.value.trim();
    if (phone && text) {
        push(chatRef, {
            name: phone, // الرقم يظهر مكان الاسم
            text,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        msgInp.value = "";
    }
}