import type {Metadata,Viewport} from "next";
import "./globals.css";
export const metadata:Metadata={title:"Afterlight — Hide & Seek",description:"Explore Blackpine in third person. Customize your hiker and play hide-and-seek with up to 20 players in a private room with nearby voice and text chat.",icons:{icon:"/favicon.svg"}};
export const viewport:Viewport={width:"device-width",initialScale:1,themeColor:"#102020"};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}<script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "6a9d8ff001624af58745c3b33bd2c876"}'></script></body></html>}
