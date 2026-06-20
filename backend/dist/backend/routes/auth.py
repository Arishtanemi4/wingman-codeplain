from fastapi import APIRouter
from pydantic import BaseModel
import pandas as pd
from typing import Optional
from backend.gen.config import USERS_CSV

router = APIRouter(prefix="/auth", tags=["auth"])

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    success: bool
    username: Optional[str] = None
    error: Optional[str] = None

@router.post("/login", response_model=LoginResponse)
async def login(req: LoginRequest):
    try:
        if not USERS_CSV.exists():
            return LoginResponse(
                success=False, 
                username=None, 
                error=f"Internal Error: User database missing at {USERS_CSV}"
            )

        # Read CSV defensively
        df = pd.read_csv(USERS_CSV)
        
        # Check if username exists
        user_row = df[df['username'] == req.username]
        
        if user_row.empty:
            return LoginResponse(
                success=False, 
                username=None, 
                error="Invalid username. User not found."
            )
        
        # Check password (plain text as per requirement)
        stored_password = str(user_row.iloc[0]['password'])
        if stored_password != req.password:
            return LoginResponse(
                success=False, 
                username=None, 
                error="Incorrect password. Please try again."
            )

        return LoginResponse(
            success=True, 
            username=req.username, 
            error=None
        )

    except Exception as e:
        return LoginResponse(
            success=False, 
            username=None, 
            error=f"Server error during login: {str(e)}"
        )