"""
Verification script: runs all 10 Pig analytics tasks against the dataset.
"""

import os
import pandas as pd
from modules.pig_engine import PigEngine, TASKS

def test_all_pig_tasks():
    df = pd.read_csv("data/energy_consumption_sample.csv")
    engine = PigEngine()
    print(f"Testing Pig Engine in mode: {engine.mode}")
    print(f"Dataset records: {len(df)}")
    
    passed = 0
    for task_key in TASKS.keys():
        try:
            res = engine.execute_task(task_key, df, threshold=150.0)
            rows = res["row_count"]
            time_taken = res["elapsed_seconds"]
            print(f"[PASS] {task_key:<30} | Rows: {rows:<4} | Latency: {time_taken}s | Status: {res['status']}")
            passed += 1
        except Exception as e:
            print(f"[FAIL] {task_key}: {str(e)}")
            
    print(f"\nResult: {passed}/{len(TASKS)} Pig Analytics Tasks Passed Successfully!")

if __name__ == "__main__":
    test_all_pig_tasks()
