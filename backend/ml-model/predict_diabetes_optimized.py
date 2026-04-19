"""
Diabetes Risk Prediction Script - OPTIMIZED MODEL

Loads trained optimized model with feature engineering.
Called from Node.js via child_process.

Model: Random Forest with engineered features
Accuracy: 74.68% test, 82.2% ROC-AUC
"""

import json
import sys
import joblib
import numpy as np
import pandas as pd
import os

# Get absolute path to models
script_dir = os.path.dirname(os.path.abspath(__file__))
models_dir = os.path.join(script_dir, 'models', 'diabetes')

# Load optimized model, scaler, and imputer
model = joblib.load(os.path.join(models_dir, 'diabetes_risk_model_optimized.pkl'))
scaler = joblib.load(os.path.join(models_dir, 'diabetes_scaler_optimized.pkl'))
imputer = joblib.load(os.path.join(models_dir, 'diabetes_imputer.pkl'))

def engineer_features(df):
    """Apply same feature engineering as training"""
    # Replace 0s with NaN for medical impossibilities
    zero_not_accepted = ['glucose', 'blood_pressure', 'skin_thickness', 'insulin', 'bmi']
    for col in zero_not_accepted:
        if col in df.columns:
            df[col] = df[col].replace(0, np.nan)
    
    # Impute missing values
    df[zero_not_accepted] = imputer.transform(df[zero_not_accepted])
    
    # Create interaction features (same as training)
    df['glucose_bmi'] = df['glucose'] * df['bmi']
    df['age_bmi'] = df['age'] * df['bmi']
    df['glucose_age'] = df['glucose'] * df['age']
    
    # Create risk indices
    df['insulin_glucose_ratio'] = df['insulin'] / (df['glucose'] + 1)
    df['bmi_age_product'] = df['bmi'] * df['age']
    
    # Binning age
    df['age_group'] = pd.cut(df['age'], bins=[0, 30, 45, 60, 100], labels=[0, 1, 2, 3]).astype(int)
    
    # BMI categories
    df['bmi_category'] = pd.cut(df['bmi'], bins=[0, 18.5, 25, 30, 100], labels=[0, 1, 2, 3]).astype(int)
    
    return df

def predict_diabetes_risk(data):
    """
    Predict diabetes risk using optimized ML model
    
    Input: {
        pregnancies: number,
        glucose: number (mg/dL),
        blood_pressure: number (mmHg),
        skin_thickness: number (mm),
        insulin: number (mu U/ml),
        bmi: number,
        diabetes_pedigree: number,
        age: number
    }
    
    Output: {
        risk_score: 0.0-1.0,
        risk_level: 'low'|'moderate'|'high'|'critical',
        confidence: 0.822 (ROC-AUC),
        factors: string[],
        recommendations: string[]
    }
    """
    
    # Create dataframe with input data
    df = pd.DataFrame([{
        'pregnancies': data.get('pregnancies', 0),
        'glucose': data.get('glucose', 100),
        'blood_pressure': data.get('blood_pressure', 80),
        'skin_thickness': data.get('skin_thickness', 20),
        'insulin': data.get('insulin', 80),
        'bmi': data.get('bmi', 25),
        'diabetes_pedigree': data.get('diabetes_pedigree', 0.5),
        'age': data.get('age', 35)
    }])
    
    # Apply feature engineering
    df_engineered = engineer_features(df)
    
    # Scale features
    features_scaled = scaler.transform(df_engineered)
    
    # Predict
    prediction = model.predict(features_scaled)[0]
    probability = model.predict_proba(features_scaled)[0][1]  # Probability of diabetes
    
    # Determine risk level based on probability
    if probability < 0.25:
        risk_level = 'low'
    elif probability < 0.50:
        risk_level = 'moderate'
    elif probability < 0.75:
        risk_level = 'high'
    else:
        risk_level = 'critical'
    
    # Generate factors based on engineered features
    factors = []
    recommendations = []
    
    glucose = data.get('glucose', 100)
    bmi = data.get('bmi', 25)
    age = data.get('age', 35)
    
    # Critical: Diabetic range glucose
    if glucose >= 126:
        factors.append(f'🔴 Fasting glucose in diabetic range: {glucose} mg/dL')
        recommendations.append('⚠️ URGENT: Consult endocrinologist immediately for diabetes diagnosis')
    elif glucose >= 100:
        factors.append(f'🟡 Prediabetes range glucose: {glucose} mg/dL')
        recommendations.append('Focus on lifestyle changes to prevent Type 2 diabetes development')
    elif glucose >= 90:
        factors.append(f'Elevated normal glucose: {glucose} mg/dL')
        recommendations.append('Monitor glucose levels and maintain healthy lifestyle')
    
    # BMI factors
    if bmi >= 30:
        factors.append(f'Obesity (BMI: {bmi:.1f}) - Major diabetes risk factor')
        recommendations.append('Weight loss of 5-10% can reduce diabetes risk by 58%')
    elif bmi >= 25:
        factors.append(f'Overweight (BMI: {bmi:.1f})')
        recommendations.append('Achieve healthy weight through balanced diet and regular exercise')
    
    # Age factors
    if age >= 45:
        factors.append(f'Age {age} years - Increased diabetes risk')
        recommendations.append('Annual diabetes screening recommended for adults 45+')
    
    # High-risk combination detected by ML
    if probability > 0.6 and len(factors) > 1:
        factors.append('ML model detected high-risk combination of factors')
        recommendations.append('Schedule comprehensive metabolic panel with your physician')
    
    if len(factors) == 0:
        factors.append('ML model detected subtle diabetes risk patterns')
        recommendations.append('Maintain healthy lifestyle and monitor blood glucose regularly')
    
    return {
        'riskScore': float(probability),
        'riskLevel': risk_level,
        'confidence': 0.822,  # ROC-AUC score (better than raw accuracy)
        'model': 'Random Forest (Optimized)',
        'factors': factors,
        'recommendations': recommendations
    }

if __name__ == "__main__":
    # Read input from stdin (JSON)
    input_data = json.loads(sys.stdin.read())
    
    # Make prediction
    result = predict_diabetes_risk(input_data)
    
    # Output JSON to stdout
    print(json.dumps(result))
