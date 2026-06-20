from dotenv import load_dotenv
load_dotenv()  # Must be first statement

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes import auth, image, analyze, personas, evaluate

app = FastAPI(title="Wingman API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(auth.router, prefix="/api")
app.include_router(image.router, prefix="/api")
app.include_router(analyze.router, prefix="/api")
app.include_router(personas.router, prefix="/api")
app.include_router(evaluate.router, prefix="/api")

@app.get("/health")
async def health_check():
    return {"status": "online"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)