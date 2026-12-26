import {env} from "cloudflare:workers";
import {communications} from "../../../server/comms.mjs";
export function POST(req:Request){return communications(req,env.DB)}
