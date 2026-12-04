import os
from pathlib import Path
from dotenv import load_dotenv
from groq import Groq
from time import sleep
load_dotenv()
my_api_key = os.getenv("GROQ_API_KEY")
if not my_api_key:
    raise ValueError("API key is required") 


JD="""
We are hiring a Backend Python Developer.

Requirements:
- Strong Python
- FastAPI or Django
- PostgreSQL
- Docker
- AWS
- REST APIs
- 2+ years of experience
"""
RESUME="""
Name: Rahul Sharma

Experience:
3 years as a Software Developer.

Skills:
Python, FastAPI, MySQL, Docker,
REST APIs, Git

Projects:
Built a food delivery backend using
FastAPI and MySQL.

Deployed applications using Docker.

"""

def ask_llm(system_prompt,user_prompt):
    sys_message = {"role": "system", "content": system_prompt},
    user_message = {"role": "user", "content": user_prompt}
    
    messages = [sys_message, user_message]
    respose = client.chat.completions.create(model=model, messages=messages)
    
    answer = respose.choices[0].message.content
    return answer


def step1_res_extract():
    # Extract skills from resume
    system_prompt="""
    
    You are a professional HR assistant. Extract the skills from the candidates resume provided.
    Only return the skills no other information. Do not invent any skillsby yourself.
    Output Format:
    Skills should be separated by commas. Just return comma separated skills do not return any other filler information
    
    """