import express from "express";
import mongoose from "mongoose";
import { DB_URI } from "../config";
import { realtimeGetWay } from "../modules";

export const bootstrapDB = async (app: express.Application, port: number) => {
  try {
    await mongoose.connect(DB_URI, { serverSelectionTimeoutMS: 30000 });
    console.log("DB Connection 🎉");
    const httpServer = app.listen(port, () => console.log(`App listen on port ${port}!`));
    realtimeGetWay.initializeIo(httpServer);
  } catch (error) {
    console.error("Fail to connect on DB ❌", error);
    process.exit(1);
  }
};
