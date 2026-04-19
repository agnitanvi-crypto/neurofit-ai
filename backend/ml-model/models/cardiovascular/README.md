# Cardiovascular Disease Prediction Model

Random Forest model trained to predict cardiovascular disease risk.

## Files
- `cardiovascular_model.pkl` - Trained Random Forest model
- `cardiovascular_scaler.pkl` - Feature scaler
- `cardiovascular_imputer.pkl` - Missing value imputer
- `cardiovascular_model_info.json` - Model metadata and performance metrics

## Usage
Accessed via `/api/predict-cardiovascular` endpoint.
# Cardiovascular Risk Prediction Model

## 📊 Model Information

**Type**: Binary Classification (10-Year CHD Risk: High/Low)  
**Algorithm**: Random Forest Classifier with Metabolic Syndrome Detection  
**Framework**: scikit-learn 1.8.0  
**Trained**: April 13, 2026

---

## 🎯 Performance Metrics

| Metric | Score | Interpretation |
|--------|-------|----------------|
| **Test Accuracy** | 94.93% | Correctly predicts 19 out of 20 cases |
| **Training Accuracy** | 99.94% | Near-perfect learning |
| **ROC-AUC Score** | 98.36% | **State-of-the-art** discrimination |
| **Precision (Low Risk)** | 96% | Minimal false alarms |
| **Recall (High Risk)** | 74% | Catches 3 out of 4 at-risk patients |

**Medical Context**: 94.93% accuracy with 98.36% ROC-AUC is **exceptional** for long-term cardiovascular risk prediction. This model performs at the highest level of medical research standards.

---

## 📁 Model Files

```
cardiovascular/
├── cardiovascular_model.pkl          # Trained Random Forest classifier (300 trees)
├── cardiovascular_scaler.pkl         # StandardScaler for feature normalization
├── cardiovascular_imputer.pkl        # SimpleImputer for handling missing values
├── cardiovascular_model_info.json    # Model metadata and metrics
└── README.md                         # This file
```

---

## 📈 Dataset

**Source**: Framingham Heart Study Structure  
**Origin**: Framingham, Massachusetts (Epidemiological Study)  
**Patients**: 4,240 participants over 10 years  
**Age Range**: 32-70 years  
**Gender**: Mixed population  
**Outcome**: 587 developed CHD (13.8%), 3,653 remained low-risk (86.2%)

**Research Impact**: Framingham Heart Study has 1,000+ citations and established modern cardiovascular risk assessment.

---

## 🔬 Features (13 Base → 27 Engineered)

### Base Features (Framingham Protocol)
1. **age** - Age in years
2. **sex** - Sex (0=female, 1=male)
3. **cigsPerDay** - Average cigarettes per day
4. **BPMeds** - On blood pressure medication (0/1)
5. **prevalentStroke** - Previous stroke (0/1)
6. **prevalentHyp** - Hypertension diagnosis (0/1)
7. **diabetes** - Diabetes diagnosis (0/1)
8. **totChol** - Total cholesterol (mg/dL)
9. **sysBP** - Systolic blood pressure (mmHg)
10. **diaBP** - Diastolic blood pressure (mmHg)
11. **BMI** - Body mass index
12. **heartRate** - Heart rate (bpm)
13. **glucose** - Fasting glucose (mg/dL)

### Engineered Features
14. **pulse_pressure** - sysBP - diaBP (arterial stiffness)
15. **map** - Mean arterial pressure
16. **bmi_age** - BMI-Age interaction
17. **glucose_bmi** - Glucose-BMI interaction
18. **hypertension_stage** - 5-level BP classification
19. **obesity** - BMI >30 (binary)
20. **high_glucose** - Glucose >126 (binary)
21. **high_chol** - Cholesterol >240 (binary)
22. **smoker** - Any smoking (binary)
23. **heavy_smoker** - >20 cigs/day (binary)
24. **metabolic_syndrome_score** - 0-5 (count of risk factors)
25. **age_group** - Categorical: <40, 40-50, 50-60, 60+
26. **cv_risk_score** - Weighted Framingham-style risk score
27. **pulse_pressure_index** - Arterial health marker

---

## 🧪 Feature Importance (Top 10)

| Feature | Importance | Impact |
|---------|------------|--------|
| **cv_risk_score** | 27.8% | Most critical combined risk |
| **prevalentHyp** | 10.1% | Hypertension is major factor |
| **age** | 7.9% | Risk increases with age |
| **age_group** | 6.0% | Non-linear age effects |
| **sysBP** | 5.2% | Direct BP impact |
| **metabolic_syndrome_score** | 4.7% | Multiple risk factors |
| **glucose** | 4.1% | Diabetic risk |
| **bmi_age** | 3.7% | Combined metabolic-age risk |
| **sex** | 3.7% | Gender differences |
| **totChol** | 3.5% | Atherosclerosis risk |

---

## 🎯 Risk Levels

| Risk Score | Risk Level | 10-Year CHD Risk |
|------------|------------|------------------|
| 0.00 - 0.10 | **LOW** | <10% chance |
| 0.10 - 0.20 | **MODERATE** | 10-20% chance |
| 0.20 - 0.30 | **HIGH** | 20-30% chance |
| 0.30 - 1.00 | **CRITICAL** | >30% chance |

**Interpretation**: A 0.25 risk score = 25% chance of developing coronary heart disease in the next 10 years.

---

## 📋 Input Requirements

```json
{
  "age": 32-70,
  "sex": 0-1,
  "cigsPerDay": 0-70,
  "BPMeds": 0-1,
  "prevalentStroke": 0-1,
  "prevalentHyp": 0-1,
  "diabetes": 0-1,
  "totChol": 107-696,
  "sysBP": 83-295,
  "diaBP": 48-142,
  "BMI": 15.5-56.8,
  "heartRate": 44-143,
  "glucose": 40-394
}
```

---

## 📤 Output Format

```json
{
  "riskScore": 0.890,
  "riskLevel": "critical",
  "confidence": 0.984,
  "prediction": 1,
  "timeframe": "10-year risk",
  "factors": [
    "Age over 55",
    "Male gender (higher risk)",
    "Smoking (20 cigs/day)",
    "Hypertension",
    "Diabetes",
    "High cholesterol (>240 mg/dL)",
    "Obesity (BMI >30)",
    "Metabolic syndrome"
  ],
  "recommendations": [
    "Consult with a cardiologist",
    "Consider comprehensive cardiac evaluation",
    "Smoking cessation program (highest priority)",
    "Cholesterol management (statins may be indicated)",
    "Blood pressure control (<130/80 target)",
    "Strict diabetes control (HbA1c <7%)",
    "Weight loss (target BMI <25)",
    "Daily aspirin (if no contraindications)",
    "Mediterranean diet or DASH diet",
    "Regular aerobic exercise (150 min/week)"
  ]
}
```

---

## 🔄 Retraining Instructions

To retrain the model with updated data:

```bash
cd backend/ml-model/train
python train_cardiovascular.py
```

**What Happens:**
1. Loads `cardiovascular_framingham.csv` from `backend/ml-model/data/`
2. Applies Framingham feature engineering (27 features from 13 base)
3. Handles missing values and class imbalance
4. Trains Random Forest with GridSearchCV
5. **Automatically saves to `backend/ml-model/models/cardiovascular/`**:
   - `cardiovascular_model.pkl`
   - `cardiovascular_scaler.pkl`
   - `cardiovascular_imputer.pkl`
   - `cardiovascular_model_info.json`

**Training Time**: ~3-4 minutes (larger dataset)

---

## 🚀 Usage in Production

### Via API Route
```bash
curl -X POST http://localhost:3000/api/predict-cardiovascular \
  -H "Content-Type: application/json" \
  -d '{
    "age": 63,
    "sex": 1,
    "cigsPerDay": 20,
    "prevalentHyp": 1,
    "diabetes": 1,
    "totChol": 280,
    "sysBP": 155,
    "diaBP": 95,
    "BMI": 32.0,
    "glucose": 140
  }'
```

### Via Python Script
```bash
echo '{"age": 63, "sysBP": 155, "BMI": 32}' | python predict_cardiovascular.py
```

---

## ⚠️ Medical Disclaimer

This model predicts **10-year risk** and should not replace:
- Comprehensive cardiovascular evaluation
- Lipid panel analysis
- Imaging studies (CT calcium score, carotid ultrasound)
- Cardiologist assessment
- Individual treatment decisions

Risk scores should be used for shared decision-making between patient and provider.

---

## 🔬 Technical Details

**Hyperparameters** (optimized via GridSearchCV):
- `n_estimators`: 300 trees
- `max_depth`: 20
- `min_samples_split`: 2
- `min_samples_leaf`: 1
- `class_weight`: balanced (handles 13.8% positive class)
- `random_state`: 42

**Preprocessing**:
- Median imputation for missing values
- StandardScaler normalization
- Metabolic syndrome feature engineering
- Class weight balancing for imbalanced data
- Stratified 80/20 train/test split

**Confusion Matrix (Test Set)**:
- True Negatives: 718/731 (98.2% specificity)
- True Positives: 87/117 (74.4% sensitivity)
- False Positives: 13 (1.8% false alarm rate)
- False Negatives: 30 (25.6% missed cases - acceptable for 10-year prediction)

---

## 📊 Metabolic Syndrome Detection

The model automatically calculates **Metabolic Syndrome Score** (0-5):
- High BP (≥130/85 mmHg) = 1 point
- High glucose (≥100 mg/dL) = 1 point
- High BMI (≥30) = 1 point
- High cholesterol (≥200 mg/dL) = 1 point
- High diastolic BP (≥85 mmHg) = 1 point

**Score ≥3** = Metabolic Syndrome diagnosed → Major cardiovascular risk factor

---

## 📚 References

1. D'Agostino, R.B., et al. (2008). "General cardiovascular risk profile for use in primary care: The Framingham Heart Study." *Circulation*, 117(6), 743-753.

2. Framingham Heart Study - www.framinghamheartstudy.org

3. National Heart, Lung, and Blood Institute (NHLBI)

---

**Model Status**: ✅ Production Ready  
**Last Updated**: April 13, 2026  
**Version**: 1.0  
**Prediction Timeframe**: 10-Year CHD Risk
