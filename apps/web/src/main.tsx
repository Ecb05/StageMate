import React from "react";
import ReactDOM from "react-dom/client";
import { ClerkProvider } from "@clerk/clerk-react";
import App from "./App";
import "./styles.css";
const key=import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
function Root(){return key?<ClerkProvider publishableKey={key}><App clerkConfigured/></ClerkProvider>:<App clerkConfigured={false}/>;}
ReactDOM.createRoot(document.getElementById("root")!).render(<React.StrictMode><Root/></React.StrictMode>);
