"""
Train Heart Disease Risk Prediction Model
Dataset: Cleveland Clinic Heart Disease (303 patients)
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, GridSearchCV
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, classification_report, roc_auc_score, confusion_matrix
import joblib
import json
from datetime import datetime

def load_data():
    """Load heart disease dataset"""
    df = pd.read_csv('../data/heart_disease_uci.csv')
    print(f"✓ Loaded {len(df)} patient records")
    print(f"✓ Features: {list(df.columns)}")
    print(f"\n📊 Dataset Info:")
    print(f"   - Patients with heart disease: {df['target'].sum()} ({df['target'].mean()*100:.1f}%)")
    print(f"   - Patients without heart disease: {(1-df['target']).sum()} ({(1-df['target']).mean()*100:.1f}%)")
    return df

def engineer_features(df):
    """Create additional features from existing ones"""
    df = df.copy()
    
    # Cardiovascular risk indices
    df['age_chol_interaction'] = df['age'] * df['chol'] / 1000
    df['bp_age_ratio'] = df['trestbps'] / df['age']
    df['max_hr_age'] = 220 - df['age'] - df['thalach']  # Heart rate reserve
    df['chol_risk'] = (df['chol'] > 240).astype(int)
    df['bp_risk'] = (df['trestbps'] > 140).astype(int)
    df['age_group'] = pd.cut(df['age'], bins=[0, 45, 55, 65, 100], labels=[0, 1, 2, 3]).astype(int)
    
    # Exercise capacity
    df['poor_exercise_capacity'] = ((df['thalach'] < 100) | (df['exang'] == 1)).astype(int)
    
    # Comprehensive risk score
    df['comprehensive_risk'] = (
        df['chol_risk'] * 0.3 +
        df['bp_risk'] * 0.3 +
        df['fbs'] * 0.2 +
        df['exang'] * 0.3 +
        (df['ca'] > 0).astype(int) * 0.4
    )
    
    print(f"\n✓ Engineered features: {df.shape[1]} total features")
    return df

def train_model(X_train, X_test, y_train, y_test):
    """Train and optimize Random Forest model"""
    
    print("\n" + "="*70)
    print("TRAINING HEART DISEASE PREDICTION MODEL")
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
        'max_depth': [10, 15, 20],
        'min_samples_split': [2, 5],
        'min_samples_leaf': [1, 2]
    }
    
    rf = RandomForestClassifier(random_state=42)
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
    print(classification_report(y_test, y_test_pred, target_names=['No Disease', 'Heart Disease']))
    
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
    print("HEART DISEASE RISK PREDICTION - ML TRAINING")
    print("="*70)
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
    
    # Load data
    df = load_data()
    
    # Engineer features
    df = engineer_features(df)
    
    # Split features and target
    X = df.drop('target', axis=1)
    y = df['target']
    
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
    os.makedirs('../models/heart-disease', exist_ok=True)
    
    joblib.dump(model, '../models/heart-disease/heart_disease_model.pkl')
    print("✓ Model saved: models/heart-disease/heart_disease_model.pkl")
    
    joblib.dump(scaler, '../models/heart-disease/heart_disease_scaler.pkl')
    print("✓ Scaler saved: models/heart-disease/heart_disease_scaler.pkl")
    
    joblib.dump(imputer, '../models/heart-disease/heart_disease_imputer.pkl')
    print("✓ Imputer saved: models/heart-disease/heart_disease_imputer.pkl")
    
    # Save metadata
    model_info = {
        'model_name': 'Heart Disease Risk Prediction',
        'dataset': 'Cleveland Clinic Heart Disease Dataset',
        'samples': len(df),
        'features': list(X.columns),
        'target': 'Heart disease presence (0=no, 1=yes)',
        'trained_at': datetime.now().isoformat(),
        'metrics': metrics,
        'model_type': 'Random Forest Classifier'
    }
    
    with open('../models/heart-disease/heart_disease_model_info.json', 'w') as f:
        json.dump(model_info, f, indent=2)
    print("✓ Model info saved: models/heart-disease/heart_disease_model_info.json")
    
    print("\n" + "="*70)
    print("✅ TRAINING COMPLETE")
    print("="*70)
    print(f"\nModel ready for predictions!")
    print(f"Test Accuracy: {metrics['test_accuracy']*100:.2f}%")
    print(f"ROC-AUC Score: {metrics['test_roc_auc']*100:.2f}%")

if __name__ == '__main__':
    main()
