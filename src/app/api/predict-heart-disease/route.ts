import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';

interface HeartDiseaseInput {
  age?: number;
  sex?: number; // 0=female, 1=male
  cp?: number; // chest pain type (0-3)
  trestbps?: number; // resting blood pressure
  chol?: number; // serum cholesterol mg/dl
  fbs?: number; // fasting blood sugar > 120 mg/dl (0/1)
  restecg?: number; // resting ECG results (0-2)
  thalach?: number; // maximum heart rate achieved
  exang?: number; // exercise induced angina (0/1)
  oldpeak?: number; // ST depression
  slope?: number; // slope of peak exercise ST (0-2)
  ca?: number; // number of major vessels (0-3)
  thal?: number; // thalassemia (0-3)
}

interface PredictionResult {
  riskScore: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  confidence: number;
  factors: string[];
  recommendations: string[];
  prediction: number;
}

export async function POST(request: NextRequest) {
  try {
    const data: HeartDiseaseInput = await request.json();

    // Path to Python script
    const scriptPath = path.join(process.cwd(), 'backend', 'ml-model', 'predict_heart_disease.py');

    // Spawn Python process
    const python = spawn('python', [scriptPath]);

    // Send input data to Python script
    python.stdin.write(JSON.stringify(data));
    python.stdin.end();

    // Collect output
    let outputData = '';
    let errorData = '';

    python.stdout.on('data', (data) => {
      outputData += data.toString();
    });

    python.stderr.on('data', (data) => {
      errorData += data.toString();
    });

    // Wait for process to complete
    const result: PredictionResult = await new Promise((resolve, reject) => {
      python.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Python process exited with code ${code}: ${errorData}`));
          return;
        }

        try {
          const prediction = JSON.parse(outputData);
          resolve(prediction);
        } catch (error) {
          reject(new Error(`Failed to parse Python output: ${outputData}`));
        }
      });
    });

    return NextResponse.json({
      success: true,
      data: result,
      modelType: 'heart_disease',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Heart disease prediction error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Prediction failed',
        modelType: 'heart_disease'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const modelInfoPath = path.join(
      process.cwd(),
      'backend',
      'ml-model',
      'models',
      'heart-disease',
      'heart_disease_model_info.json'
    );

    const modelInfo = JSON.parse(await fs.readFile(modelInfoPath, 'utf-8'));

    return NextResponse.json({
      success: true,
      modelInfo,
      status: 'operational',
      endpoint: '/api/predict-heart-disease'
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: 'Model info not available',
        status: 'error'
      },
      { status: 500 }
    );
  }
}
