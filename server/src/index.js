import express from "express";
import { APP_NAME } from "@app/shared";

// We only start a bare server here. Config, database and routes come in C1.3.
const app = express();
const port = 5000;


app.get('/',(req, res)=>{
  res.send("running")
})

app.listen(port, () => {
  console.log(`${APP_NAME} server running on http://localhost:${port}`);
});
