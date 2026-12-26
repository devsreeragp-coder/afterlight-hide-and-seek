import {html} from "../game/menu.mjs";
import Boot from "./boot";
export default function Page(){return <><main id="game" inert dangerouslySetInnerHTML={{__html:html}}/><Boot/></>}
