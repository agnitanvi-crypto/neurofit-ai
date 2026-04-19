"""
Download authentic medical datasets for training

Data sources:
1. UCI Heart Disease Dataset (UCI Machine Learning Repository)
2. Pima Indians Diabetes Dataset  
3. Framingham Heart Study (public subset)

These are real medical datasets used in research papers.
Stores data as both CSV and JSON files.
"""

import os
import urllib.request
import pandas as pd
import json

def download_file(url, filename):
    """Download file from URL"""
    if os.path.exists(filename):
        print(f"✓ {filename} already exists")
        return True
    
    try:
        print(f"Downloading {filename}...")
        urllib.request.urlretrieve(url, filename)
        print(f"✓ Downloaded {filename}")
        return True
    except Exception as e:
        print(f"✗ Error downloading {filename}: {e}")
        return False

def main():
    # Create data directory
    os.makedirs('../data', exist_ok=True)
    
    print("=" * 70)
    print("DOWNLOADING AUTHENTIC MEDICAL DATASETS")
    print("=" * 70)
    print()
    
    # Dataset 1: Heart Disease (UCI)
    print("1. UCI Heart Disease Dataset")
    print("   Source: UCI Machine Learning Repository")
    print("   Papers: 100+ research papers")
    print("   Samples: 303 patients from Cleveland Clinic")
    
    heart_url = "https://archive.ics.uci.edu/ml/machine-learning-databases/heart-disease/processed.cleveland.data"
    heart_csv = "../data/heart_disease_uci.csv"
    heart_json = "../data/heart_disease_uci.json"
    
    if download_file(heart_url, heart_csv):
        columns = ['age', 'sex', 'cp', 'trestbps', 'chol', 'fbs', 'restecg', 
                   'thalach', 'exang', 'oldpeak', 'slope', 'ca', 'thal', 'target']
        df = pd.read_csv(heart_csv, names=columns)
        df.to_csv(heart_csv, index=False)
        
        data_json = {
            "dataset": "UCI Heart Disease",
            "source": "UCI Machine Learning Repository - Cleveland Clinic",
            "samples": len(df),
            "features": columns,
            "description": "Heart disease diagnosis with angiography results",
            "data": df.to_dict(orient='records')
        }
        with open(heart_json, 'w') as f:
            json.dump(data_json, f, indent=2)
        
        print(f"   ✓ {len(df)} records saved")
        print(f"   ✓ CSV: {heart_csv}")
        print(f"   ✓ JSON: {heart_json}")
    print()
    
    # Dataset 2: Diabetes (Pima Indians)
    print("2. Pima Indians Diabetes Dataset")
    print("   Source: National Institute of Diabetes")
    print("   Papers: 200+ research papers")
    print("   Samples: 768 female patients")
    
    diabetes_url = "https://raw.githubusercontent.com/jbrownlee/Datasets/master/pima-indians-diabetes.data.csv"
    diabetes_csv = "../data/diabetes_pima.csv"
    diabetes_json = "../data/diabetes_pima.json"
    
    if download_file(diabetes_url, diabetes_csv):
        columns = ['pregnancies', 'glucose', 'blood_pressure', 'skin_thickness',
                   'insulin', 'bmi', 'diabetes_pedigree', 'age', 'outcome']
        df = pd.read_csv(diabetes_csv, names=columns)
        df.to_csv(diabetes_csv, index=False)
        
        data_json = {
            "dataset": "Pima Indians Diabetes",
            "source": "National Institute of Diabetes and Digestive and Kidney Diseases",
            "samples": len(df),
            "features": columns,
            "description": "Diabetes diagnostic measurements from Pima Indian women",
            "data": df.to_dict(orient='records')
        }
        with open(diabetes_json, 'w') as f:
            json.dump(data_json, f, indent=2)
        
        print(f"   ✓ {len(df)} records saved")
        print(f"   ✓ CSV: {diabetes_csv}")
        print(f"   ✓ JSON: {diabetes_json}")
    print()
    
    # Dataset 3: Framingham Heart Study
    print("3. Framingham Heart Study (Public Subset)")
    print("   Source: Framingham Heart Study")
    print("   Papers: 1000+ citations")
    print("   Samples: ~4000 patients over 10 years")
    
    framingham_url = "https://raw.githubusercontent.com/dibyendubiswas1998/ML-Feature-Engineering/master/framingham.csv"
    framingham_csv = "../data/framingham_heart_study.csv"
    framingham_json = "../data/framingham_heart_study.json"
    
    if download_file(framingham_url, framingham_csv):
        df = pd.read_csv(framingham_url)
        df.to_csv(framingham_csv, index=False)
        
        data_json = {
            "dataset": "Framingham Heart Study",
            "source": "Framingham Heart Study (public derived dataset)",
            "samples": len(df),
            "features": df.columns.tolist(),
            "description": "Longitudinal cardiovascular disease risk factors study",
            "data": df.to_dict(orient='records')
        }
        with open(framingham_json, 'w') as f:
            json.dump(data_json, f, indent=2)
        
        print(f"   ✓ {len(df)} records saved")
        print(f"   ✓ CSV: {framingham_csv}")
        print(f"   ✓ JSON: {framingham_json}")
        print(f"   Features: {', '.join(df.columns[:6])}...")
    print()
    
    print("=" * 70)
    print("✅ DOWNLOAD COMPLETE")
    print("=" * 70)
    print()
    print("📁 Files saved in: backend/ml-model/data/")
    print()
    print("CSV files (for Python training):")
    print("  - heart_disease_uci.csv")
    print("  - diabetes_pima.csv")
    print("  - framingham_heart_study.csv")
    print()
    print("JSON files (for Node.js/TypeScript):")
    print("  - heart_disease_uci.json")
    print("  - diabetes_pima.json")
    print("  - framingham_heart_study.json")
    print()
    print("🚀 Next steps:")
    print("  python train_hypertension.py  # Train with real data")
    print("  python train_diabetes.py      # Train with real data")

if __name__ == "__main__":
    main()
