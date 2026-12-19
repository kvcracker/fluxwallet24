// Messaging only. This worker never caches the application or its HTML.
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');
firebase.initializeApp(Object.fromEntries(new URL(self.location).searchParams));
// FCM displays the server-provided Flux Wallet title, logo, amount and receipt link.
firebase.messaging();