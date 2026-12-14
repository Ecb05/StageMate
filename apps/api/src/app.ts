import express,{type Request,type Response,type NextFunction} from "express";
import cors from "cors";
import {clerkMiddleware,getAuth} from "@clerk/express";

export function createServer(){
 const app=express();
 app.use(cors({origin:process.env.CLIENT_ORIGIN??"http://localhost:5173",credentials:true}));
 app.use(express.json({limit:"1mb"}));
 app.use(clerkMiddleware());
 app.get("/api/v1/health",(_req,res)=>res.json({success:true,data:{service:"stagemate-api",status:"ok",timestamp:new Date().toISOString()}}));
 app.get("/api/v1/me",requireUser,(req,res)=>res.json({success:true,data:{clerkUserId:getAuth(req).userId}}));
 app.use((err:unknown,_req:Request,res:Response,_next:NextFunction)=>{
  console.error("Unhandled API error:",err);
  res.status(500).json({success:false,error:{code:"INTERNAL_ERROR",message:"An unexpected error occurred."}});
 });
 return app;
}
function requireUser(req:Request,res:Response,next:NextFunction){
 const {userId}=getAuth(req);
 if(!userId){res.status(401).json({success:false,error:{code:"UNAUTHORIZED",message:"Sign in to continue."}});return;}
 next();
}
