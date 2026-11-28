import os 
from pathlib import Path
from time import sleep
from dotenv import load_dotenv
from groq import Groq
import re
load_dotenv()
my_api_key=os.getenv("GROQ_API_KEY")
if not my_api_key:
    raise ValueError("API key not found")
client=Groq(api_key=my_api_key)