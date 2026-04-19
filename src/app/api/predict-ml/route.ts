import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import * as path from 'path';

/**
 * ML-Based Diabetes Risk Prediction API
 * 
 * POST /api/predict-ml
 * 
 * Body: {
 *   pregnancies?: number,
 *   glucose?: number,
 *   bloodPressure?: number,
 *   skinThickness?: number,
 *   insulin?: number,
 *   bmi?: number,
 *   diabetesPedigree?: number,
 *   age?: number
 * }
 * 
 * Returns: {
 *   riskScore: number,
 *   riskLevel: string,
 *   confidence: number,
 *   factors: string[],
 *   recommendations: string[]
 * }
 */

interface DiabetesPredictionInput {
  pregnancies?: number;
  glucose?: number;
  bloodPressure?: number;
  skinThickness?: number;
  insulin?: number;
  bmi?: number;
  diabetesPedigree?: number;
  age?: number;
}

interface DiabetesPredictionOutput {
  risk_score: number;
  risk_level: 'low' | 'moderate' | 'high' | 'critical';
  confidence: number;
  model: string;
  factors: string[];
  recommendations: string[];
}

async function callPythonML(data: DiabetesPredictionInput): Promise<DiabetesPredictionOutput> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(process.cwd(), 'backend/ml-model/predict_diabetes_optimized.py');
    const python = spawn('python', [scriptPath]);
    
    let output = '';
    let error = '';
    
    python.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    python.stderr.on('data', (data) => {
      error += data.toString();
    });
    
    python.on('close', (code) => {
      if (code !== 0) {
        console.error('Python ML script error:', error);
        reject(new Error(`ML prediction failed: ${error}`));
        return;
      }
      
      try {
        const result = JSON.parse(output);
        resolve(result);
      } catch (err) {
        console.error('Failed to parse ML output:', output);
        reject(new Error(`Invalid ML response: ${err}`));
      }
    });
    
    // Send input data to Python script
    const pythonInput = {
      pregnancies: data.pregnancies,
      glucose: data.glucose,
      blood_pressure: data.bloodPressure,
      skin_thickness: data.skinThickness,
      insulin: data.insulin,
      bmi: data.bmi,
      diabetes_pedigree: data.diabetesPedigree,
      age: data.age
    };
    
    python.stdin.write(JSON.stringify(pythonInput));
    python.stdin.end();
  });
}

export async function POST(request: NextRequest) {
  try {
    const data: DiabetesPredictionInput = await request.json();
    
    // Validate required fields
    if (!data.glucose && !data.bmi && !data.age) {
      return NextResponse.json(
        { error: 'At least glucose, BMI, or age is required for prediction' },
        { status: 400 }
      );
    }
    
    // Call Python ML model
    console.log('🤖 Calling ML model with data:', data);
    const prediction = await callPythonML(data);
    console.log('✅ ML prediction received:', prediction);
    
    // Return prediction
    return NextResponse.json({
      success: true,
      prediction: {
        riskScore: prediction.risk_score,
        riskLevel: prediction.risk_level,
        confidence: prediction.confidence,
        model: prediction.model,
        factors: prediction.factors,
        recommendations: prediction.recommendations
      }
    });
    
  } catch (error) {
    console.error('ML API error:', error);
    
    return NextResponse.json(
      { 
        success: false,
        error: 'ML prediction failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    model: 'Diabetes Risk Prediction - Random Forest (Optimized)',
    accuracy: '74.68%',
    roc_auc: '82.2%',
    dataset: 'Pima Indians Diabetes (768 patients)'
  });
}
