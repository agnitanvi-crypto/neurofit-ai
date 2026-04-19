"""
Train Cardiovascular Risk Prediction Model
Dataset: Framingham Heart Study Structure (4240 patients)
Predicts 10-year coronary heart disease risk
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, classification_report, roc_auc_score, confusion_matrix
import joblib
import json
from datetime import datetime

def load_data():
    """Load cardiovascular dataset"""
    df = pd.read_csv('../data/cardiovascular_framingham.csv')
    print(f"✓ Loaded {len(df)} patient records")
    print(f"✓ Features: {list(df.columns)}")
    print(f"\n📊 Dataset Info:")
    print(f"   - Patients with 10-year CHD risk: {df['TenYearCHD'].sum()} ({df['TenYearCHD'].mean()*100:.1f}%)")
    print(f"   - Patients without CHD risk: {(1-df['TenYearCHD']).sum()} ({(1-df['TenYearCHD']).mean()*100:.1f}%)")
    return df

def engineer_features(df):
    """Create additional features from existing ones"""
    df = df.copy()
    
    # Cardiovascular risk indices
    df['pulse_pressure'] = df['sysBP'] - df['diaBP']
    df['map'] = (df['sysBP'] + 2*df['diaBP']) / 3  # Mean arterial pressure
    df['bmi_age'] = df['BMI'] * df['age'] / 100
    df['glucose_bmi'] = df['glucose'] * df['BMI'] / 100
    
    # Risk categories
    df['hypertension_stage'] = pd.cut(df['sysBP'], bins=[0, 120, 130, 140, 180, 300], labels=[0, 1, 2, 3, 4]).astype(float)
    df['obesity'] = (df['BMI'] > 30).astype(int)
    df['high_glucose'] = (df['glucose'] > 126).astype(int)
    df['high_chol'] = (df['totChol'] > 240).astype(int)
    df['smoker'] = (df['cigsPerDay'] > 0).astype(int)
    df['heavy_smoker'] = (df['cigsPerDay'] > 20).astype(int)
    
    # Metabolic syndrome components (3+ indicates metabolic syndrome)
    df['metabolic_syndrome_score'] = (
        (df['sysBP'] > 130).astype(int) +
        (df['diaBP'] > 85).astype(int) +
        (df['glucose'] > 100).astype(int) +
        (df['BMI'] > 30).astype(int) +
        (df['totChol'] > 200).astype(int)
    )
    
    # Age risk groups
    df['age_group'] = pd.cut(df['age'], bins=[0, 40, 50, 60, 100], labels=[0, 1, 2, 3]).astype(int)
    
    # Comprehensive cardiovascular risk score
    df['cv_risk_score'] = (
        (df['age'] > 55).astype(int) * 0.3 +
        df['sex'] * 0.2 +
        df['smoker'] * 0.3 +
        df['prevalentHyp'] * 0.3 +
        df['diabetes'] * 0.4 +
        (df['totChol'] > 240).astype(int) * 0.3 +
        (df['sysBP'] > 140).astype(int) * 0.4 +
        df['obesity'] * 0.2
    )
    
    print(f"\n✓ Engineered features: {df.shape[1]} total features")
    return df

def train_model(X_train, X_test, y_train, y_test):
    """Train and optimize Random Forest model"""
    
    print("\n" + "="*70)
    print("TRAINING CARDIOVASCULAR RISK PREDICTION MODEL")
    print("="*70)
    
    # Impute missing values
    imputer = SimpleImputer(strategy='median')
    X_train_imputed = imputer.fit_transform(X_train)
    X_test_imputed = imputer.transform(X_test)
    
    # Scale features
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train_imputed)
    X_test_scaled = scaler.transform(X_test_imputed)
    
    # Hyperparameter tuning
    print("\n🔍 Hyperparameter tuning...")
    param_grid = {
        'n_estimators': [100, 200, 300],
        'max_depth': [15, 20, 25],
        'min_samples_split': [2, 5],
        'min_samples_leaf': [1, 2]
    }
    
    rf = RandomForestClassifier(random_state=42, class_weight='balanced')  # Handle imbalanced data
    grid_search = GridSearchCV(rf, param_grid, cv=5, scoring='roc_auc', n_jobs=-1)
    grid_search.fit(X_train_scaled, y_train)
    
    best_model = grid_search.best_estimator_
    print(f"✓ Best parameters: {grid_search.best_params_}")
    
    # Predictions
    y_train_pred = best_model.predict(X_train_scaled)
    y_test_pred = best_model.predict(X_test_scaled)
    
    # Probabilities for ROC-AUC
    y_train_proba = best_model.predict_proba(X_train_scaled)[:, 1]
    y_test_proba = best_model.predict_proba(X_test_scaled)[:, 1]
    
    # Metrics
    train_acc = accuracy_score(y_train, y_train_pred)
    test_acc = accuracy_score(y_test, y_test_pred)
    train_auc = roc_auc_score(y_train, y_train_proba)
    test_auc = roc_auc_score(y_test, y_test_proba)
    
    print("\n" + "="*70)
    print("RESULTS")
    print("="*70)
    print(f"\n📊 Training Accuracy: {train_acc:.4f} ({train_acc*100:.2f}%)")
    print(f"📊 Test Accuracy: {test_acc:.4f} ({test_acc*100:.2f}%)")
    print(f"🎯 Training ROC-AUC: {train_auc:.4f} ({train_auc*100:.2f}%)")
    print(f"🎯 Test ROC-AUC: {test_auc:.4f} ({test_auc*100:.2f}%)")
    
    print("\n📈 Classification Report (Test Set):")
    print(classification_report(y_test, y_test_pred, target_names=['Low Risk', 'High Risk']))
    
    print("\n🔢 Confusion Matrix:")
    cm = confusion_matrix(y_test, y_test_pred)
    print(f"   True Negatives: {cm[0,0]}, False Positives: {cm[0,1]}")
    print(f"   False Negatives: {cm[1,0]}, True Positives: {cm[1,1]}")
    
    # Feature importance
    feature_importance = pd.DataFrame({
        'feature': X_train.columns,
        'importance': best_model.feature_importances_
    }).sort_values('importance', ascending=False)
    
    print("\n🔝 Top 10 Most Important Features:")
    for idx, row in feature_importance.head(10).iterrows():
        print(f"   {row['feature']}: {row['importance']:.4f} ({row['importance']*100:.1f}%)")
    
    return best_model, scaler, imputer, {
        'train_accuracy': float(train_acc),
        'test_accuracy': float(test_acc),
        'train_roc_auc': float(train_auc),
        'test_roc_auc': float(test_auc),
        'feature_importance': feature_importance.head(10).to_dict('records'),
        'best_params': grid_search.best_params_
    }

def main():
    print("="*70)
    print("CARDIOVASCULAR RISK PREDICTION - ML TRAINING")
    print("="*70)
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
    
    # Load data
    df = load_data()
    
    # Engineer features
    df = engineer_features(df)
    
    # Split features and target
    X = df.drop('TenYearCHD', axis=1)
    y = df['TenYearCHD']
    
    # Train/test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"\n✓ Training set: {len(X_train)} patients")
    print(f"✓ Test set: {len(X_test)} patients")
    
    # Train model
    model, scaler, imputer, metrics = train_model(X_train, X_test, y_train, y_test)
    
    # Save model
    print("\n" + "="*70)
    print("SAVING MODEL")
    print("="*70)
    
    # Create organized folder
    os.makedirs('../models/cardiovascular', exist_ok=True)
    
    joblib.dump(model, '../models/cardiovascular/cardiovascular_model.pkl')
    print("✓ Model saved: models/cardiovascular/cardiovascular_model.pkl")
    
    joblib.dump(scaler, '../models/cardiovascular/cardiovascular_scaler.pkl')
    print("✓ Scaler saved: models/cardiovascular/cardiovascular_scaler.pkl")
    
    joblib.dump(imputer, '../models/cardiovascular/cardiovascular_imputer.pkl')
    print("✓ Imputer saved: models/cardiovascular/cardiovascular_imputer.pkl")
    
    # Save metadata
    model_info = {
        'model_name': 'Cardiovascular Risk Prediction',
        'dataset': 'Framingham Heart Study Structure',
        'samples': len(df),
        'features': list(X.columns),
        'target': '10-year coronary heart disease risk (0=low, 1=high)',
        'trained_at': datetime.now().isoformat(),
        'metrics': metrics,
        'model_type': 'Random Forest Classifier'
    }
    
    with open('../models/cardiovascular/cardiovascular_model_info.json', 'w') as f:
        json.dump(model_info, f, indent=2)
    print("✓ Model info saved: models/cardiovascular/cardiovascular_model_info.json")
    
    print("\n" + "="*70)
    print("✅ TRAINING COMPLETE")
    print("="*70)
    print(f"\nModel ready for predictions!")
    print(f"Test Accuracy: {metrics['test_accuracy']*100:.2f}%")
    print(f"ROC-AUC Score: {metrics['test_roc_auc']*100:.2f}%")

if __name__ == '__main__':
    main()
