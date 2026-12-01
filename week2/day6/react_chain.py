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
model = "openai/gpt-oss-120b"


# tool
def get_product_price(product):
    if product=="iphone 17":
        return 50000
    elif product=="iphone 15":
        return 40000
    else:
        return 0
    
def calculator(expression):
    try:
        return eval(expression)
    except:
        return "cla error"
    
tools={
    "get_product_price":get_product_price,
    "calculator":calculator,
}
system_prompt="""
you are an shopping assistant.

you have these tools:
get_product_price(product)
claculator(expression)
IMPORTANT:
call tools exactly like these examles:
Action:get_product_price("iphone 17")
Action:calculator("50000-1000")
Never write:
get_product_price(products="iphone 17")
Never write:
calculator(expression="50000-1000")


Follow these rules:
1. Decide what you need to do next.
2. Call ONLY ONE tool at a time.
3. After writing an Action, STOP immediately.
4. Never guess or invent a tool result.
5. Wait until you receive an Observation.
6. Then decide your next action.
7. When the task is complete, give the Final Answer.


Format:

Thought: what you need to do
Action: tool_name(argument)

When finished:

Final Answer: your answer


"""
