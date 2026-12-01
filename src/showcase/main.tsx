import {StrictMode} from "react";import {createRoot} from "react-dom/client";import App from "./App";import "../kit/foundations/type.css";import "../kit/styles.css";import "../kit/appearance.css";import "../kit/material-colors.css";import "../kit/tree.css";import "../kit/menu.css";import "../kit/snackbar.css";import "./showcase.css";
const fontStyles = document.createElement("link");
fontStyles.rel = "stylesheet";
fontStyles.href = "/fonts.css";
document.head.append(fontStyles);
createRoot(document.getElementById("root")!).render(<StrictMode><App/></StrictMode>);
