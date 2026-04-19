import { NextRequest, NextResponse } from 'next/server';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs/promises';

interface CardiovascularInput {
  age?: number;
  sex?: number; // 0=female, 1=male
  cigsPerDay?: number; // cigarettes per day
  BPMeds?: number; // on BP medication (0/1)
  prevalentStroke?: number; // prevalent stroke (0/1)
  prevalentHyp?: number; // prevalent hypertension (0/1)
  diabetes?: number; // diabetes (0/1)
  totChol?: number; // total cholesterol mg/dl
  sysBP?: number; // systolic blood pressure
  diaBP?: number; // diastolic blood pressure
  BMI?: number; // body mass index
  heartRate?: number; // heart rate
  glucose?: number; // fasting glucose mg/dl
}

interface PredictionResult {
  riskScore: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  confidence: number;
  factors: string[];
  recommendations: string[];
  prediction: number;
  timeframe: string;
}

export async function POST(request: NextRequest) {
  try {
    const data: CardiovascularInput = await request.json();

    // Path to Python script
    const scriptPath = path.join(process.cwd(), 'backend', 'ml-model', 'predict_cardiovascular.py');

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
      modelType: 'cardiovascular',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Cardiovascular prediction error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Prediction failed',
        modelType: 'cardiovascular'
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
      'cardiovascular',
      'cardiovascular_model_info.json'
    );

    const modelInfo = JSON.parse(await fs.readFile(modelInfoPath, 'utf-8'));

    return NextResponse.json({
      success: true,
      modelInfo,
      status: 'operational',
      endpoint: '/api/predict-cardiovascular'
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
