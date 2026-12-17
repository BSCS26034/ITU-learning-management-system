
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBKNWNfPV9lss4e548xZaX1GDnkwJgzUJ0",
    authDomain: "itu-lms-422e3.firebaseapp.com",
    projectId: "itu-lms-422e3",
    storageBucket: "itu-lms-422e3.firebasestorage.app",
    messagingSenderId: "630183988054",
    appId: "1:630183988054:web:c49ced0d005712990b24f7",
    measurementId: "G-7ZZJ05YESX"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
