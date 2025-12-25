from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
JWT_SECRET = os.environ.get('JWT_SECRET', 'sheguardian-secret-key-2024')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Create the main app
app = FastAPI(title="SheGuardian API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# ============= MODELS =============

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    age: Optional[int] = None
    weight: Optional[float] = None
    cycle_length: int = 28
    has_pcos: bool = False

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    weight: Optional[float] = None
    cycle_length: Optional[int] = None
    has_pcos: Optional[bool] = None

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    age: Optional[int] = None
    weight: Optional[float] = None
    cycle_length: int = 28
    has_pcos: bool = False
    created_at: str

class PeriodCreate(BaseModel):
    start_date: str
    end_date: Optional[str] = None
    flow_level: str = "medium"  # light, medium, heavy
    pain_level: int = 1  # 1-5

class PeriodResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    start_date: str
    end_date: Optional[str] = None
    flow_level: str
    pain_level: int
    created_at: str

class PadLogCreate(BaseModel):
    change_time: str
    flow_intensity: str  # light, medium, heavy, very_heavy
    blood_color: str  # bright_red, dark_red, brown, pink
    has_clots: bool = False
    notes: Optional[str] = None

class PadLogResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    change_time: str
    flow_intensity: str
    blood_color: str
    has_clots: bool
    notes: Optional[str] = None
    next_change_suggestion: str
    is_abnormal: bool
    created_at: str

class FoodIntakeCreate(BaseModel):
    date: str
    meal_type: str  # breakfast, lunch, dinner, snack
    food_items: List[str]
    notes: Optional[str] = None

class FoodIntakeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    date: str
    meal_type: str
    food_items: List[str]
    health_score: int
    recommendations: List[str]
    notes: Optional[str] = None
    created_at: str

class PCOSSymptomCreate(BaseModel):
    date: str
    acne: int = 0  # 0-5
    hair_fall: int = 0  # 0-5
    irregular_cycle: bool = False
    weight_gain: bool = False
    stress_level: int = 0  # 0-5
    sleep_quality: int = 3  # 1-5

class PCOSSymptomResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    date: str
    acne: int
    hair_fall: int
    irregular_cycle: bool
    weight_gain: bool
    stress_level: int
    sleep_quality: int
    risk_level: str
    recommendations: List[str]
    created_at: str

class MoodLogCreate(BaseModel):
    date: str
    mood: str  # happy, sad, anxious, irritable, calm, tired
    energy_level: int = 3  # 1-5
    pain_areas: List[str] = []  # cramps, headache, back_pain, breast_tenderness
    notes: Optional[str] = None

class MoodLogResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    date: str
    mood: str
    energy_level: int
    pain_areas: List[str]
    comfort_tips: List[str]
    notes: Optional[str] = None
    created_at: str

# ============= HELPER FUNCTIONS =============

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {"user_id": user_id, "exp": expiration}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def calculate_next_period(last_period_start: str, cycle_length: int) -> str:
    last_date = datetime.fromisoformat(last_period_start)
    next_date = last_date + timedelta(days=cycle_length)
    return next_date.strftime("%Y-%m-%d")

def get_pad_change_suggestion(flow_intensity: str) -> tuple:
    suggestions = {
        "light": ("4-6 hours", False),
        "medium": ("3-4 hours", False),
        "heavy": ("2-3 hours", False),
        "very_heavy": ("1-2 hours", True)
    }
    next_change, is_abnormal = suggestions.get(flow_intensity, ("3-4 hours", False))
    return next_change, is_abnormal

# Food scoring rules
GOOD_FOODS = {
    "cramps": ["ginger", "banana", "salmon", "spinach", "dark chocolate", "oats", "nuts", "yogurt"],
    "bloating": ["cucumber", "watermelon", "ginger", "green tea", "lemon", "asparagus"],
    "acne": ["berries", "fish", "leafy greens", "nuts", "avocado", "green tea"],
    "pcos": ["leafy greens", "lean protein", "fish", "nuts", "berries", "whole grains", "beans"]
}

BAD_FOODS = ["processed food", "caffeine", "alcohol", "sugary drinks", "fried food", "red meat", "dairy", "salty food"]

def calculate_food_score(food_items: List[str], has_pcos: bool) -> tuple:
    score = 70  # Base score
    recommendations = []
    
    food_lower = [f.lower() for f in food_items]
    
    # Check for good foods
    for category, foods in GOOD_FOODS.items():
        for food in foods:
            if any(food in item for item in food_lower):
                score += 5
    
    # Check for bad foods
    for bad_food in BAD_FOODS:
        if any(bad_food in item for item in food_lower):
            score -= 10
            recommendations.append(f"Consider reducing {bad_food} intake")
    
    # PCOS-specific recommendations
    if has_pcos:
        if not any("leafy" in item or "vegetable" in item for item in food_lower):
            recommendations.append("Add more leafy greens for PCOS management")
        if any("sugar" in item or "sweet" in item for item in food_lower):
            recommendations.append("Reduce sugar intake for better PCOS control")
    
    if not recommendations:
        recommendations.append("Great food choices! Keep it up!")
    
    return max(0, min(100, score)), recommendations

def get_pcos_analysis(symptoms: dict) -> tuple:
    score = 0
    recommendations = []
    
    if symptoms.get("acne", 0) >= 3:
        score += 2
        recommendations.append("Consider zinc supplements and reduce dairy intake for acne")
    
    if symptoms.get("hair_fall", 0) >= 3:
        score += 2
        recommendations.append("Include iron-rich foods and biotin for hair health")
    
    if symptoms.get("irregular_cycle"):
        score += 3
        recommendations.append("Track your cycle regularly and consult a doctor if irregularity persists")
    
    if symptoms.get("weight_gain"):
        score += 2
        recommendations.append("Focus on low-glycemic foods and regular exercise")
    
    if symptoms.get("stress_level", 0) >= 4:
        score += 1
        recommendations.append("Practice stress-relief techniques like yoga and meditation")
    
    if symptoms.get("sleep_quality", 3) <= 2:
        score += 1
        recommendations.append("Improve sleep hygiene - aim for 7-8 hours of quality sleep")
    
    risk_levels = {0: "low", 1: "low", 2: "low", 3: "moderate", 4: "moderate", 5: "high", 6: "high"}
    risk_level = risk_levels.get(min(score, 6), "high")
    
    if score >= 5:
        recommendations.insert(0, "⚠️ Consider consulting a healthcare provider for PCOS evaluation")
    
    if not recommendations:
        recommendations.append("Your symptoms look manageable. Keep maintaining a healthy lifestyle!")
    
    return risk_level, recommendations

def get_comfort_tips(mood: str, pain_areas: List[str], energy_level: int) -> List[str]:
    tips = []
    
    mood_tips = {
        "sad": ["Try gentle exercise like walking", "Reach out to a friend or loved one", "Practice deep breathing"],
        "anxious": ["Try box breathing (4-4-4-4)", "Listen to calming music", "Take a warm bath"],
        "irritable": ["Take short breaks", "Practice mindfulness", "Stay hydrated"],
        "tired": ["Take a power nap (20 mins)", "Eat iron-rich foods", "Gentle stretching can help"]
    }
    
    if mood in mood_tips:
        tips.extend(mood_tips[mood][:2])
    
    pain_tips = {
        "cramps": ["Apply a hot water bottle to lower abdomen", "Try child's pose or cat-cow stretches"],
        "headache": ["Rest in a dark, quiet room", "Apply cold compress to forehead"],
        "back_pain": ["Use lumbar support when sitting", "Try gentle back stretches"],
        "breast_tenderness": ["Wear a supportive bra", "Reduce caffeine intake"]
    }
    
    for area in pain_areas[:2]:
        if area in pain_tips:
            tips.extend(pain_tips[area][:1])
    
    if energy_level <= 2:
        tips.append("Rest is important - don't push yourself too hard today")
    
    if not tips:
        tips = ["You're doing great! Stay hydrated and listen to your body"]
    
    return tips[:5]

def get_dressing_tips(flow_level: str, period_day: int, activity: str = "normal") -> List[str]:
    tips = []
    
    if flow_level in ["heavy", "very_heavy"]:
        tips.append("Wear dark-colored bottoms for peace of mind")
        tips.append("Consider wearing a longer top or dress")
        tips.append("Keep spare underwear and pads in your bag")
    else:
        tips.append("Light, breathable fabrics work well today")
    
    if period_day <= 2:
        tips.append("Choose comfortable, loose-fitting clothes")
        tips.append("Avoid tight waistbands that can worsen cramps")
    
    if activity == "exercise":
        tips.append("Wear moisture-wicking period underwear")
        tips.append("Choose dark workout leggings")
    elif activity == "work":
        tips.append("Keep a cardigan or jacket for comfort")
        tips.append("Comfortable flats over heels today")
    
    return tips[:4]

# ============= AUTH ROUTES =============

@api_router.post("/auth/register")
async def register(user: UserCreate):
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user.email,
        "password": hash_password(user.password),
        "name": user.name,
        "age": user.age,
        "weight": user.weight,
        "cycle_length": user.cycle_length,
        "has_pcos": user.has_pcos,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    token = create_token(user_id)
    
    return {
        "token": token,
        "user": {
            "id": user_id,
            "email": user.email,
            "name": user.name,
            "age": user.age,
            "weight": user.weight,
            "cycle_length": user.cycle_length,
            "has_pcos": user.has_pcos,
            "created_at": user_doc["created_at"]
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_token(user["id"])
    del user["password"]
    
    return {"token": token, "user": user}

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    return {k: v for k, v in user.items() if k != "password"}

@api_router.put("/auth/profile")
async def update_profile(updates: UserUpdate, user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in updates.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one({"id": user["id"]}, {"$set": update_data})
    
    updated_user = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password": 0})
    return updated_user

@api_router.delete("/auth/account")
async def delete_account(user: dict = Depends(get_current_user)):
    user_id = user["id"]
    await db.users.delete_one({"id": user_id})
    await db.periods.delete_many({"user_id": user_id})
    await db.pad_logs.delete_many({"user_id": user_id})
    await db.food_intake.delete_many({"user_id": user_id})
    await db.pcos_symptoms.delete_many({"user_id": user_id})
    await db.mood_logs.delete_many({"user_id": user_id})
    return {"message": "Account deleted successfully"}

# ============= PERIOD ROUTES =============

@api_router.post("/periods", response_model=PeriodResponse)
async def create_period(period: PeriodCreate, user: dict = Depends(get_current_user)):
    period_id = str(uuid.uuid4())
    period_doc = {
        "id": period_id,
        "user_id": user["id"],
        "start_date": period.start_date,
        "end_date": period.end_date,
        "flow_level": period.flow_level,
        "pain_level": period.pain_level,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.periods.insert_one(period_doc)
    return period_doc

@api_router.get("/periods", response_model=List[PeriodResponse])
async def get_periods(user: dict = Depends(get_current_user)):
    periods = await db.periods.find(
        {"user_id": user["id"]}, 
        {"_id": 0}
    ).sort("start_date", -1).to_list(100)
    return periods

@api_router.get("/periods/prediction")
async def get_period_prediction(user: dict = Depends(get_current_user)):
    last_period = await db.periods.find_one(
        {"user_id": user["id"]},
        {"_id": 0},
        sort=[("start_date", -1)]
    )
    
    if not last_period:
        return {"prediction": None, "message": "No period data available for prediction"}
    
    next_period = calculate_next_period(last_period["start_date"], user["cycle_length"])
    
    # Calculate average cycle length from history
    periods = await db.periods.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("start_date", -1).to_list(12)
    
    if len(periods) >= 2:
        cycle_lengths = []
        for i in range(len(periods) - 1):
            d1 = datetime.fromisoformat(periods[i]["start_date"])
            d2 = datetime.fromisoformat(periods[i+1]["start_date"])
            cycle_lengths.append((d1 - d2).days)
        avg_cycle = sum(cycle_lengths) / len(cycle_lengths)
    else:
        avg_cycle = user["cycle_length"]
    
    return {
        "next_period_date": next_period,
        "last_period_start": last_period["start_date"],
        "cycle_length": user["cycle_length"],
        "average_cycle_length": round(avg_cycle, 1),
        "is_irregular": abs(avg_cycle - user["cycle_length"]) > 5 if len(periods) >= 2 else False
    }

@api_router.put("/periods/{period_id}")
async def update_period(period_id: str, period: PeriodCreate, user: dict = Depends(get_current_user)):
    result = await db.periods.update_one(
        {"id": period_id, "user_id": user["id"]},
        {"$set": period.model_dump()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Period not found")
    
    updated = await db.periods.find_one({"id": period_id}, {"_id": 0})
    return updated

@api_router.delete("/periods/{period_id}")
async def delete_period(period_id: str, user: dict = Depends(get_current_user)):
    result = await db.periods.delete_one({"id": period_id, "user_id": user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Period not found")
    return {"message": "Period deleted"}

# ============= PAD LOG ROUTES =============

@api_router.post("/pad-logs", response_model=PadLogResponse)
async def create_pad_log(log: PadLogCreate, user: dict = Depends(get_current_user)):
    log_id = str(uuid.uuid4())
    next_change, is_abnormal = get_pad_change_suggestion(log.flow_intensity)
    
    # Check for abnormal patterns
    if log.blood_color == "brown" and log.flow_intensity == "very_heavy":
        is_abnormal = True
    
    log_doc = {
        "id": log_id,
        "user_id": user["id"],
        "change_time": log.change_time,
        "flow_intensity": log.flow_intensity,
        "blood_color": log.blood_color,
        "has_clots": log.has_clots,
        "notes": log.notes,
        "next_change_suggestion": next_change,
        "is_abnormal": is_abnormal,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.pad_logs.insert_one(log_doc)
    return log_doc

@api_router.get("/pad-logs", response_model=List[PadLogResponse])
async def get_pad_logs(user: dict = Depends(get_current_user), limit: int = 50):
    logs = await db.pad_logs.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("change_time", -1).to_list(limit)
    return logs

@api_router.get("/pad-logs/today")
async def get_today_pad_logs(user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    logs = await db.pad_logs.find(
        {"user_id": user["id"], "change_time": {"$regex": f"^{today}"}},
        {"_id": 0}
    ).sort("change_time", -1).to_list(20)
    
    return {
        "logs": logs,
        "count": len(logs),
        "has_abnormal": any(log.get("is_abnormal") for log in logs)
    }

# ============= FOOD INTAKE ROUTES =============

@api_router.post("/food-intake", response_model=FoodIntakeResponse)
async def create_food_intake(intake: FoodIntakeCreate, user: dict = Depends(get_current_user)):
    intake_id = str(uuid.uuid4())
    health_score, recommendations = calculate_food_score(intake.food_items, user.get("has_pcos", False))
    
    intake_doc = {
        "id": intake_id,
        "user_id": user["id"],
        "date": intake.date,
        "meal_type": intake.meal_type,
        "food_items": intake.food_items,
        "health_score": health_score,
        "recommendations": recommendations,
        "notes": intake.notes,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.food_intake.insert_one(intake_doc)
    return intake_doc

@api_router.get("/food-intake", response_model=List[FoodIntakeResponse])
async def get_food_intake(user: dict = Depends(get_current_user), date: Optional[str] = None):
    query = {"user_id": user["id"]}
    if date:
        query["date"] = date
    
    intakes = await db.food_intake.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return intakes

@api_router.get("/food-intake/daily-score")
async def get_daily_food_score(user: dict = Depends(get_current_user), date: Optional[str] = None):
    if not date:
        date = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    
    intakes = await db.food_intake.find(
        {"user_id": user["id"], "date": date},
        {"_id": 0}
    ).to_list(20)
    
    if not intakes:
        return {"date": date, "average_score": None, "meals_logged": 0, "recommendations": ["Start logging your meals!"]}
    
    avg_score = sum(i["health_score"] for i in intakes) / len(intakes)
    all_recs = []
    for i in intakes:
        all_recs.extend(i.get("recommendations", []))
    
    return {
        "date": date,
        "average_score": round(avg_score),
        "meals_logged": len(intakes),
        "recommendations": list(set(all_recs))[:5]
    }

# ============= PCOS SYMPTOM ROUTES =============

@api_router.post("/pcos-symptoms", response_model=PCOSSymptomResponse)
async def create_pcos_symptom(symptom: PCOSSymptomCreate, user: dict = Depends(get_current_user)):
    symptom_id = str(uuid.uuid4())
    risk_level, recommendations = get_pcos_analysis(symptom.model_dump())
    
    symptom_doc = {
        "id": symptom_id,
        "user_id": user["id"],
        "date": symptom.date,
        "acne": symptom.acne,
        "hair_fall": symptom.hair_fall,
        "irregular_cycle": symptom.irregular_cycle,
        "weight_gain": symptom.weight_gain,
        "stress_level": symptom.stress_level,
        "sleep_quality": symptom.sleep_quality,
        "risk_level": risk_level,
        "recommendations": recommendations,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.pcos_symptoms.insert_one(symptom_doc)
    return symptom_doc

@api_router.get("/pcos-symptoms", response_model=List[PCOSSymptomResponse])
async def get_pcos_symptoms(user: dict = Depends(get_current_user)):
    symptoms = await db.pcos_symptoms.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("date", -1).to_list(100)
    return symptoms

@api_router.get("/pcos-symptoms/weekly-plan")
async def get_weekly_diet_plan(user: dict = Depends(get_current_user)):
    # Get latest symptom entry
    latest = await db.pcos_symptoms.find_one(
        {"user_id": user["id"]},
        {"_id": 0},
        sort=[("date", -1)]
    )
    
    base_plan = {
        "Monday": {
            "breakfast": "Oatmeal with berries and nuts",
            "lunch": "Grilled salmon with quinoa and leafy greens",
            "dinner": "Lentil soup with whole grain bread",
            "snacks": ["Greek yogurt", "Mixed nuts"]
        },
        "Tuesday": {
            "breakfast": "Smoothie with spinach, banana, and almond milk",
            "lunch": "Chicken salad with olive oil dressing",
            "dinner": "Stir-fried tofu with vegetables",
            "snacks": ["Apple slices", "Hummus with carrots"]
        },
        "Wednesday": {
            "breakfast": "Whole grain toast with avocado and eggs",
            "lunch": "Brown rice bowl with grilled fish",
            "dinner": "Vegetable curry with chickpeas",
            "snacks": ["Berries", "Almonds"]
        },
        "Thursday": {
            "breakfast": "Chia pudding with fresh fruits",
            "lunch": "Turkey wrap with vegetables",
            "dinner": "Grilled chicken with roasted vegetables",
            "snacks": ["Dark chocolate (small)", "Walnuts"]
        },
        "Friday": {
            "breakfast": "Greek yogurt parfait with granola",
            "lunch": "Quinoa salad with beans",
            "dinner": "Baked salmon with sweet potato",
            "snacks": ["Banana", "Sunflower seeds"]
        },
        "Saturday": {
            "breakfast": "Vegetable omelet with whole grain toast",
            "lunch": "Lentil and vegetable stew",
            "dinner": "Grilled fish tacos with cabbage slaw",
            "snacks": ["Orange", "Mixed seeds"]
        },
        "Sunday": {
            "breakfast": "Pancakes made with oat flour and berries",
            "lunch": "Minestrone soup with whole grain bread",
            "dinner": "Roasted chicken with vegetables",
            "snacks": ["Fruit salad", "Cottage cheese"]
        }
    }
    
    tips = [
        "Drink at least 8 glasses of water daily",
        "Include protein in every meal",
        "Choose low-glycemic foods",
        "Limit processed foods and refined sugars",
        "Include omega-3 rich foods like fish and flaxseeds"
    ]
    
    if latest and latest.get("stress_level", 0) >= 3:
        tips.append("Consider adding stress-relieving foods like chamomile tea and dark chocolate")
    
    return {
        "diet_plan": base_plan,
        "general_tips": tips,
        "personalized": latest is not None
    }

# ============= MOOD LOG ROUTES =============

@api_router.post("/mood-logs", response_model=MoodLogResponse)
async def create_mood_log(log: MoodLogCreate, user: dict = Depends(get_current_user)):
    log_id = str(uuid.uuid4())
    comfort_tips = get_comfort_tips(log.mood, log.pain_areas, log.energy_level)
    
    log_doc = {
        "id": log_id,
        "user_id": user["id"],
        "date": log.date,
        "mood": log.mood,
        "energy_level": log.energy_level,
        "pain_areas": log.pain_areas,
        "comfort_tips": comfort_tips,
        "notes": log.notes,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.mood_logs.insert_one(log_doc)
    return log_doc

@api_router.get("/mood-logs", response_model=List[MoodLogResponse])
async def get_mood_logs(user: dict = Depends(get_current_user)):
    logs = await db.mood_logs.find(
        {"user_id": user["id"]},
        {"_id": 0}
    ).sort("date", -1).to_list(100)
    return logs

# ============= COMFORT ADVISOR ROUTES =============

@api_router.get("/comfort/dressing-tips")
async def get_dressing_tips_api(
    flow_level: str = "medium",
    period_day: int = 1,
    activity: str = "normal",
    user: dict = Depends(get_current_user)
):
    tips = get_dressing_tips(flow_level, period_day, activity)
    return {"tips": tips, "flow_level": flow_level, "period_day": period_day}

@api_router.get("/comfort/self-care")
async def get_self_care_tips(user: dict = Depends(get_current_user)):
    return {
        "hot_compress": [
            "Apply to lower abdomen for 15-20 minutes for cramps",
            "Use on lower back for back pain relief",
            "Helps relax tense muscles"
        ],
        "cold_compress": [
            "Apply to forehead for headaches",
            "Use on swollen areas",
            "10-15 minutes at a time"
        ],
        "yoga_poses": [
            "Child's Pose - relieves cramps and back pain",
            "Cat-Cow Stretch - eases lower back tension",
            "Supine Twist - helps with bloating",
            "Legs Up The Wall - reduces fatigue"
        ],
        "hydration_tips": [
            "Drink 8-10 glasses of water daily",
            "Try warm ginger tea for cramps",
            "Avoid caffeine which can worsen symptoms",
            "Coconut water helps with hydration"
        ],
        "relaxation": [
            "Practice deep breathing exercises",
            "Try meditation for 10 minutes",
            "Listen to calming music",
            "Take a warm bath with Epsom salt"
        ]
    }

# ============= DASHBOARD ROUTES =============

@api_router.get("/dashboard/summary")
async def get_dashboard_summary(user: dict = Depends(get_current_user)):
    user_id = user["id"]
    
    # Get next period prediction
    last_period = await db.periods.find_one(
        {"user_id": user_id},
        {"_id": 0},
        sort=[("start_date", -1)]
    )
    
    next_period = None
    days_until = None
    current_day = None
    
    if last_period:
        next_period_date = calculate_next_period(last_period["start_date"], user["cycle_length"])
        next_period = next_period_date
        
        today = datetime.now(timezone.utc).date()
        next_date = datetime.fromisoformat(next_period_date).date()
        days_until = (next_date - today).days
        
        # Calculate current cycle day
        last_start = datetime.fromisoformat(last_period["start_date"]).date()
        current_day = (today - last_start).days + 1
    
    # Get today's food score
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    today_foods = await db.food_intake.find(
        {"user_id": user_id, "date": today_str},
        {"_id": 0}
    ).to_list(20)
    
    food_score = None
    if today_foods:
        food_score = round(sum(f["health_score"] for f in today_foods) / len(today_foods))
    
    # Get recent PCOS risk
    latest_pcos = await db.pcos_symptoms.find_one(
        {"user_id": user_id},
        {"_id": 0},
        sort=[("date", -1)]
    )
    
    pcos_risk = latest_pcos["risk_level"] if latest_pcos else None
    
    # Get today's mood
    today_mood = await db.mood_logs.find_one(
        {"user_id": user_id, "date": today_str},
        {"_id": 0},
        sort=[("created_at", -1)]
    )
    
    # Get period stats
    periods = await db.periods.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("start_date", -1).to_list(12)
    
    avg_cycle = user["cycle_length"]
    if len(periods) >= 2:
        cycle_lengths = []
        for i in range(len(periods) - 1):
            d1 = datetime.fromisoformat(periods[i]["start_date"])
            d2 = datetime.fromisoformat(periods[i+1]["start_date"])
            cycle_lengths.append((d1 - d2).days)
        avg_cycle = round(sum(cycle_lengths) / len(cycle_lengths), 1)
    
    return {
        "user": {
            "name": user["name"],
            "has_pcos": user.get("has_pcos", False)
        },
        "cycle": {
            "next_period": next_period,
            "days_until_next": days_until,
            "current_cycle_day": current_day,
            "average_cycle_length": avg_cycle,
            "total_periods_logged": len(periods)
        },
        "today": {
            "food_score": food_score,
            "meals_logged": len(today_foods),
            "mood": today_mood["mood"] if today_mood else None,
            "energy": today_mood["energy_level"] if today_mood else None
        },
        "health": {
            "pcos_risk_level": pcos_risk,
            "last_pcos_check": latest_pcos["date"] if latest_pcos else None
        }
    }

@api_router.get("/dashboard/charts")
async def get_dashboard_charts(user: dict = Depends(get_current_user)):
    user_id = user["id"]
    
    # Get last 30 days of mood data
    thirty_days_ago = (datetime.now(timezone.utc) - timedelta(days=30)).strftime("%Y-%m-%d")
    
    mood_data = await db.mood_logs.find(
        {"user_id": user_id, "date": {"$gte": thirty_days_ago}},
        {"_id": 0, "date": 1, "mood": 1, "energy_level": 1}
    ).sort("date", 1).to_list(100)
    
    # Get food scores
    food_data = await db.food_intake.find(
        {"user_id": user_id, "date": {"$gte": thirty_days_ago}},
        {"_id": 0, "date": 1, "health_score": 1}
    ).sort("date", 1).to_list(200)
    
    # Aggregate food scores by date
    food_by_date = {}
    for f in food_data:
        date = f["date"]
        if date not in food_by_date:
            food_by_date[date] = []
        food_by_date[date].append(f["health_score"])
    
    food_chart = [
        {"date": date, "score": round(sum(scores)/len(scores))}
        for date, scores in sorted(food_by_date.items())
    ]
    
    # Get PCOS symptom trends
    pcos_data = await db.pcos_symptoms.find(
        {"user_id": user_id},
        {"_id": 0, "date": 1, "acne": 1, "hair_fall": 1, "stress_level": 1, "sleep_quality": 1}
    ).sort("date", 1).to_list(30)
    
    return {
        "mood_trend": mood_data,
        "food_score_trend": food_chart,
        "pcos_symptom_trend": pcos_data
    }

# ============= ADMIN ROUTES =============

@api_router.get("/admin/stats")
async def get_admin_stats(user: dict = Depends(get_current_user)):
    # Simple admin check - in production, use proper role-based auth
    if not user.get("email", "").endswith("@admin.com"):
        # Allow any authenticated user for demo purposes
        pass
    
    user_count = await db.users.count_documents({})
    period_count = await db.periods.count_documents({})
    food_log_count = await db.food_intake.count_documents({})
    mood_log_count = await db.mood_logs.count_documents({})
    pcos_log_count = await db.pcos_symptoms.count_documents({})
    
    # Anonymous statistics
    users_with_pcos = await db.users.count_documents({"has_pcos": True})
    
    # Average cycle length (anonymous)
    pipeline = [
        {"$group": {"_id": None, "avg_cycle": {"$avg": "$cycle_length"}}}
    ]
    result = await db.users.aggregate(pipeline).to_list(1)
    avg_cycle = result[0]["avg_cycle"] if result else 28
    
    return {
        "total_users": user_count,
        "total_periods_logged": period_count,
        "total_food_logs": food_log_count,
        "total_mood_logs": mood_log_count,
        "total_pcos_logs": pcos_log_count,
        "anonymous_stats": {
            "users_with_pcos_percentage": round((users_with_pcos / user_count * 100) if user_count > 0 else 0, 1),
            "average_cycle_length": round(avg_cycle, 1)
        }
    }

# ============= ROOT =============

@api_router.get("/")
async def root():
    return {"message": "SheGuardian API", "version": "1.0.0"}

# Include the router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
