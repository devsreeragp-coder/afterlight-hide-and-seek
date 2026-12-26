import {env} from "cloudflare:workers";
import {roomService} from "../../../server/rooms.mjs";
export function POST(req:Request){return roomService(req,env.DB)}
