"""
Heart Disease Risk Prediction Script
Loads trained model and makes predictions
Called from Node.js API route via subprocess
"""

import sys
import json
import joblib
import pandas as pd
import numpy as np
import os

# Get the directory where the script is located
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(SCRIPT_DIR, 'models', 'heart-disease')

def load_models():
    """Load the trained model, scaler, and imputer"""
    model_path = os.path.join(MODEL_DIR, 'heart_disease_model.pkl')
    scaler_path = os.path.join(MODEL_DIR, 'heart_disease_scaler.pkl')
    imputer_path = os.path.join(MODEL_DIR, 'heart_disease_imputer.pkl')
    
    model = joblib.load(model_path)
    scaler = joblib.load(scaler_path)
    imputer = joblib.load(imputer_path)
    
    return model, scaler, imputer

def engineer_features(data):
    """Apply same feature engineering as training"""
    df = pd.DataFrame([data])
    
    # Ensure all base features exist with defaults
    defaults = {
        'age': 50, 'sex': 0, 'cp': 0, 'trestbps': 120, 'chol': 200,
        'fbs': 0, 'restecg': 0, 'thalach': 150, 'exang': 0,
        'oldpeak': 0, 'slope': 0, 'ca': 0, 'thal': 0
    }
    
    for key, value in defaults.items():
        if key not in df.columns:
            df[key] = value
    
    # Feature engineering (same as training)
    df['age_chol_interaction'] = df['age'] * df['chol'] / 1000
    df['bp_age_ratio'] = df['trestbps'] / df['age']
    df['max_hr_age'] = 220 - df['age'] - df['thalach']
    df['chol_risk'] = (df['chol'] > 240).astype(int)
    df['bp_risk'] = (df['trestbps'] > 140).astype(int)
    df['age_group'] = pd.cut(df['age'], bins=[0, 45, 55, 65, 100], labels=[0, 1, 2, 3]).astype(float)
    df['poor_exercise_capacity'] = ((df['thalach'] < 100) | (df['exang'] == 1)).astype(int)
    df['comprehensive_risk'] = (
        df['chol_risk'] * 0.3 +
        df['bp_risk'] * 0.3 +
        df['fbs'] * 0.2 +
        df['exang'] * 0.3 +
        (df['ca'] > 0).astype(int) * 0.4
    )
    
    # Drop target if it exists
    if 'target' in df.columns:
        df = df.drop('target', axis=1)
    
    return df

def predict(input_data):
    """Make prediction from input data"""
    # Load models
    model, scaler, imputer = load_models()
    
    # Engineer features
    df = engineer_features(input_data)
    
    # Impute and scale
    df_imputed = imputer.transform(df)
    df_scaled = scaler.transform(df_imputed)
    
    # Predict
    prediction = model.predict(df_scaled)[0]
    probability = model.predict_proba(df_scaled)[0]
    risk_score = float(probability[1])  # Probability of heart disease
    
    # Determine risk level
    if risk_score < 0.3:
        risk_level = 'low'
    elif risk_score < 0.5:
        risk_level = 'moderate'
    elif risk_score < 0.7:
        risk_level = 'high'
    else:
        risk_level = 'critical'
    
    # Identify risk factors
    factors = []
    if input_data.get('age', 50) > 55:
        factors.append('Age over 55')
    if input_data.get('chol', 200) > 240:
        factors.append('High cholesterol (>240 mg/dL)')
    if input_data.get('trestbps', 120) > 140:
        factors.append('High blood pressure (>140 mmHg)')
    if input_data.get('fbs', 0) == 1:
        factors.append('Elevated fasting blood sugar')
    if input_data.get('exang', 0) == 1:
        factors.append('Exercise-induced chest pain')
    if input_data.get('cp', 0) > 0:
        factors.append('Chest pain symptoms')
    if input_data.get('ca', 0) > 0:
        factors.append('Vessel blockage detected')
    
    # Generate recommendations
    recommendations = []
    if risk_score > 0.5:
        recommendations.append('Consult with a cardiologist')
        recommendations.append('Consider cardiac stress test')
    if input_data.get('chol', 200) > 240:
        recommendations.append('Cholesterol management (diet and/or medication)')
    if input_data.get('trestbps', 120) > 140:
        recommendations.append('Blood pressure control measures')
    if input_data.get('exang', 0) == 1:
        recommendations.append('Cardiac workup for exercise-induced symptoms')
    if risk_score > 0.3:
        recommendations.append('Regular cardiovascular monitoring')
        recommendations.append('Heart-healthy diet (Mediterranean or DASH)')
        recommendations.append('Regular moderate exercise (as tolerated)')
    
    return {
        'riskScore': risk_score,
        'riskLevel': risk_level,
        'confidence': 0.967,  # Model ROC-AUC score
        'factors': factors,
        'recommendations': recommendations,
        'prediction': int(prediction)
    }

def main():
    """Main function - reads from stdin, outputs to stdout"""
    try:
        # Read input from stdin
        input_line = sys.stdin.read()
        input_data = json.loads(input_line)
        
        # Make prediction
        result = predict(input_data)
        
        # Output result as JSON
        print(json.dumps(result))
        sys.exit(0)
        
    except Exception as e:
        error_result = {
            'error': str(e),
            'riskScore': 0.5,
            'riskLevel': 'unknown',
            'confidence': 0,
            'factors': ['Error in prediction'],
            'recommendations': ['Please consult a healthcare provider']
        }
        print(json.dumps(error_result))
        sys.exit(1)

if __name__ == '__main__':
    main()
