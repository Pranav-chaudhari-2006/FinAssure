import React from "react";
import ReactDOM from "react-dom/client";
import "@/index.css";
import App from "@/App";

import * as serviceWorkerRegistration from './serviceWorkerRegistration';

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <App />
);

// Unregister service worker so every deployment is served fresh immediately
serviceWorkerRegistration.unregister();

// Redeploy trigger: sync UI with latest changes

