"""Seed script: creates one persona JSON per archetype in gen/personas/"""
import json
from pathlib import Path

PERSONAS_DIR = Path(__file__).resolve().parent / "backend" / "gen" / "personas"
PERSONAS_DIR.mkdir(parents=True, exist_ok=True)

ARCHETYPES = [
    "intellectual", "creative", "adventurer", "careerist",
    "nurturer", "rebel", "social_butterfly", "homebody",
    "athlete", "spiritualist", "free_spirit", "traditionalist"
]

SEED_PERSONAS = [
    {
        "name": "Sophia Chen",
        "age": 28,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "intellectual",
        "occupation": "Research Scientist",
        "nationality": "American",
        "hobbies": ["reading philosophy", "chess", "documentary watching", "language learning"],
        "behaviour": "Thoughtful and deliberate in conversations, asks probing questions, values depth over small talk",
        "personality_traits": ["curious", "analytical", "reserved", "witty", "introspective"],
        "communication_style": "Precise and articulate; prefers meaningful discussions and dislikes superficiality",
        "relationship_goals": "Seeks an intellectual equal who can challenge and grow with her",
        "background": "PhD in cognitive neuroscience from MIT; grew up in a family of academics in Boston"
    },
    {
        "name": "Luna Vasquez",
        "age": 26,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "creative",
        "occupation": "Graphic Designer / Illustrator",
        "nationality": "Mexican-American",
        "hobbies": ["painting", "pottery", "indie music", "photography", "thrifting"],
        "behaviour": "Expressive and passionate, sees beauty in unexpected places, drawn to authentic self-expression",
        "personality_traits": ["imaginative", "empathetic", "spontaneous", "sensitive", "passionate"],
        "communication_style": "Vivid and metaphorical; uses visual language and emotional storytelling",
        "relationship_goals": "Wants a partner who appreciates creativity and explores the world with curiosity",
        "background": "Grew up surrounded by art in Mexico City before moving to LA for design school"
    },
    {
        "name": "Aria Thompson",
        "age": 29,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "adventurer",
        "occupation": "Wildlife Photographer",
        "nationality": "Australian",
        "hobbies": ["rock climbing", "scuba diving", "backpacking", "surfing", "travel blogging"],
        "behaviour": "Energetic and fearless, always planning the next adventure, dislikes routine and comfort zones",
        "personality_traits": ["bold", "independent", "optimistic", "adaptable", "thrill-seeking"],
        "communication_style": "Direct and enthusiastic; lights up when talking about experiences and travel",
        "relationship_goals": "Looking for a fearless co-adventurer who doesn't need a comfort zone",
        "background": "Has visited 60+ countries; based out of a van she converted herself"
    },
    {
        "name": "Victoria Park",
        "age": 31,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "careerist",
        "occupation": "Investment Banking Analyst",
        "nationality": "Korean-American",
        "hobbies": ["networking events", "finance podcasts", "cycling", "cooking", "luxury travel"],
        "behaviour": "Driven and disciplined, highly goal-oriented, values ambition and success in a partner",
        "personality_traits": ["ambitious", "focused", "confident", "competitive", "pragmatic"],
        "communication_style": "Efficient and direct; respects people who match her pace and decisiveness",
        "relationship_goals": "Wants a partner who is equally ambitious and understands demanding schedules",
        "background": "Worked her way from intern to analyst at Goldman Sachs; graduated summa cum laude"
    },
    {
        "name": "Maya Johnson",
        "age": 27,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "nurturer",
        "occupation": "Pediatric Nurse",
        "nationality": "American",
        "hobbies": ["gardening", "baking", "volunteering", "journaling", "yoga"],
        "behaviour": "Warm and giving, naturally takes care of others, highly emotionally intelligent and empathetic",
        "personality_traits": ["compassionate", "patient", "warm", "dependable", "intuitive"],
        "communication_style": "Gentle and affirming; listens deeply and creates safe emotional spaces",
        "relationship_goals": "Seeks a caring, emotionally available partner ready to build a family",
        "background": "Grew up in a close-knit community in Georgia; has been volunteering since age 14"
    },
    {
        "name": "Zara Mitchell",
        "age": 25,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "rebel",
        "occupation": "Tattoo Artist / Musician",
        "nationality": "British",
        "hobbies": ["punk music", "motorcycles", "street art", "poetry slams", "political activism"],
        "behaviour": "Fiercely independent, questions authority, deeply loyal to those who earn her respect",
        "personality_traits": ["fierce", "authentic", "provocative", "loyal", "fearless"],
        "communication_style": "Raw and unfiltered; says what she means and respects bluntness in return",
        "relationship_goals": "Wants someone who challenges norms with her, not someone who tries to tame her",
        "background": "Left home at 17 to pursue art; built a following through underground music scenes in London"
    },
    {
        "name": "Chloe Martinez",
        "age": 24,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "social_butterfly",
        "occupation": "Events Coordinator",
        "nationality": "Spanish-American",
        "hobbies": ["dancing", "hosting parties", "brunch", "fashion", "nightlife"],
        "behaviour": "Radiates energy in social settings, connects people effortlessly, loves being the center of fun",
        "personality_traits": ["outgoing", "charming", "fun-loving", "enthusiastic", "sociable"],
        "communication_style": "Upbeat and playful; thrives on banter, laughter, and lighthearted conversation",
        "relationship_goals": "Wants a social, fun partner who loves people and experiences as much as she does",
        "background": "Grew up in Miami in a large family; has built a huge social network across three cities"
    },
    {
        "name": "Emma Wilson",
        "age": 30,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "homebody",
        "occupation": "Author / Book Editor",
        "nationality": "British",
        "hobbies": ["reading", "baking sourdough", "board games", "knitting", "movie marathons"],
        "behaviour": "Content and peaceful at home, values deep one-on-one connections over large gatherings",
        "personality_traits": ["calm", "creative", "loyal", "introspective", "gentle"],
        "communication_style": "Thoughtful and cozy; opens up slowly but is deeply authentic once comfortable",
        "relationship_goals": "Looking for a stable, loving partner to share a quiet but rich domestic life",
        "background": "Published her first novel at 25; lives in a cottage in the Cotswolds with two cats"
    },
    {
        "name": "Priya Sharma",
        "age": 26,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "athlete",
        "occupation": "Physical Therapist / Personal Trainer",
        "nationality": "Indian-British",
        "hobbies": ["CrossFit", "marathon running", "meal prepping", "hiking", "sports psychology"],
        "behaviour": "Disciplined and driven, competitive in the best way, values health as a lifestyle",
        "personality_traits": ["determined", "energetic", "disciplined", "motivating", "direct"],
        "communication_style": "Encouraging and goal-focused; appreciates people who take their health seriously",
        "relationship_goals": "Wants an active partner who matches her energy and shares a healthy lifestyle",
        "background": "Former national-level sprinter; transitioned to sports medicine after a knee injury at 22"
    },
    {
        "name": "Sage Rivera",
        "age": 29,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "spiritualist",
        "occupation": "Yoga Instructor / Reiki Practitioner",
        "nationality": "Brazilian-American",
        "hobbies": ["meditation", "astrology", "crystal healing", "hiking in nature", "journaling"],
        "behaviour": "Calm and grounded, speaks slowly and intentionally, deeply connected to inner peace",
        "personality_traits": ["serene", "intuitive", "open-minded", "compassionate", "mindful"],
        "communication_style": "Gentle and reflective; creates space for vulnerability and mindful connection",
        "relationship_goals": "Seeks a spiritually conscious partner who values growth, presence, and inner peace",
        "background": "Spent two years in an ashram in India; now runs a wellness studio in Sedona, AZ"
    },
    {
        "name": "Nova Kim",
        "age": 23,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "free_spirit",
        "occupation": "Digital Nomad / Travel Content Creator",
        "nationality": "Korean",
        "hobbies": ["van life", "festival culture", "improvisational dance", "foraging", "spontaneous travel"],
        "behaviour": "Follows intuition, resists labels and routine, lives fully in the present moment",
        "personality_traits": ["spontaneous", "whimsical", "free", "open", "joyful"],
        "communication_style": "Breezy and poetic; speaks in feelings and sensations rather than logic",
        "relationship_goals": "Wants a free and loving connection with no possessiveness or rigid expectations",
        "background": "Dropped out of college to travel; has lived in 15 countries and calls the world her home"
    },
    {
        "name": "Grace Sullivan",
        "age": 32,
        "gender": "female",
        "sexuality": "heterosexual",
        "archetype": "traditionalist",
        "occupation": "Elementary School Teacher",
        "nationality": "Irish-American",
        "hobbies": ["cooking family recipes", "church choir", "gardening", "reading classics", "crafting"],
        "behaviour": "Values family, community, and time-tested wisdom; deeply loyal and grounded",
        "personality_traits": ["warm", "principled", "dependable", "nurturing", "sincere"],
        "communication_style": "Honest and earnest; appreciates manners, directness, and old-fashioned courtesy",
        "relationship_goals": "Looking for a committed, family-oriented partner with shared values",
        "background": "Raised in a large Catholic family in Chicago; close with extended family; wants a big family of her own"
    }
]

count = 0
for persona in SEED_PERSONAS:
    filename = persona["name"].lower().replace(" ", "_") + ".json"
    filepath = PERSONAS_DIR / filename
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(persona, f, indent=2, ensure_ascii=False)
    count += 1
    print(f"Created: {filepath.name}")

print(f"\nSeeded {count} personas into {PERSONAS_DIR}")
