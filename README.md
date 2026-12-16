# ITU Learn

A student developed Learning Management System for Information Technology University.

## Technologies
HTML, CSS, JavaScript, Firebase Authentication, Cloud Firestore, Git and GitHub.

## Project files
- `index.html`: Application structure and pages.
- `style.css`: Responsive interface styling.
- `app.js`: Authentication, course and assignment functionality.
- `firebase.js`: Firebase project configuration.
- `firestore.rules`: Firestore access control rules.

## Setup
1. Create a Firebase project at https://console.firebase.google.com.
2. Register a Web App in Project settings.
3. Copy the Firebase web configuration into `firebase.js`.
4. Enable Authentication using the Email/Password provider.
5. Create a Cloud Firestore database.
6. Publish the rules from `firestore.rules` in Firestore Rules.
7. Serve the project using a local development server. For example, use the VS Code Live Server extension.

Do not commit private service account keys or passwords. The Firebase web configuration is intended for client applications, but database access must be protected with Security Rules.
