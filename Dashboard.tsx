import { useState, useRef, useEffect } from 'react';
import { Camera, StopCircle, AlertCircle } from 'lucide-react';
import { supabase, MissingPerson } from '../lib/supabase';
import { detectAllFaces, findBestMatches, loadModels } from '../lib/faceRecognition';
import * as faceapi from '@vladmandic/face-api';

interface Match {
  person: MissingPerson;
  similarity: number;
}

export default function LiveCamera() {
  const [isActive, setIsActive] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [status, setStatus] = useState<string>('Click "Start Camera" to begin');
  const [missingPersons, setMissingPersons] = useState<MissingPerson[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    loadMissingPersons();
    loadModels();
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const loadMissingPersons = async () => {
    const { data } = await supabase
      .from('missing_persons')
      .select('*')
      .eq('status', 'missing');

    if (data) {
      setMissingPersons(data);
    }
  };

  const startCamera = async () => {
    try {
      setStatus('Starting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;

        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current) {
            videoRef.current.play();
            setIsActive(true);
            setStatus('Camera active - Detecting faces...');
            startDetection();
          }
        };
      }
    } catch (error) {
      setStatus('Failed to access camera. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }

    setIsActive(false);
    setStatus('Camera stopped');
    setMatches([]);

    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
    }
  };

  const startDetection = () => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
    }

    detectionIntervalRef.current = window.setInterval(async () => {
      await detectFaces();
    }, 2000);
  };

  const detectFaces = async () => {
    if (!videoRef.current || !canvasRef.current || !isActive) return;

    try {
      const detections = await detectAllFaces(videoRef.current);

      if (canvasRef.current && videoRef.current) {
        const displaySize = {
          width: videoRef.current.videoWidth,
          height: videoRef.current.videoHeight,
        };

        canvasRef.current.width = displaySize.width;
        canvasRef.current.height = displaySize.height;

        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, displaySize.width, displaySize.height);

          if (detections.length > 0) {
            setStatus(`Detected ${detections.length} face(s) - Matching...`);

            const resizedDetections = faceapi.resizeResults(detections, displaySize);

            faceapi.draw.drawDetections(canvasRef.current, resizedDetections);
            faceapi.draw.drawFaceLandmarks(canvasRef.current, resizedDetections);

            const newMatches: Match[] = [];

            for (const detection of detections) {
              const bestMatches = await findBestMatches(
                detection.descriptor,
                missingPersons
              );

              for (const match of bestMatches) {
                const person = missingPersons.find((p) => p.id === match.id);
                if (person && !newMatches.find((m) => m.person.id === person.id)) {
                  newMatches.push({ person, similarity: match.similarity });
                }
              }
            }

            if (newMatches.length > 0) {
              setMatches(newMatches);
              setStatus(`MATCH FOUND! ${newMatches.length} potential match(es)`);
            } else {
              setStatus(`Detected ${detections.length} face(s) - No matches`);
              setMatches([]);
            }
          } else {
            setStatus('No faces detected - Keep face visible');
            setMatches([]);
          }
        }
      }
    } catch (error) {
      console.error('Detection error:', error);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Live Camera Recognition</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white shadow-md rounded-lg p-6">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                <div
                  className={`w-3 h-3 rounded-full ${
                    isActive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
                  }`}
                />
                <span className="text-sm font-semibold text-gray-700">{status}</span>
              </div>
              <div className="flex gap-2">
                {!isActive ? (
                  <button
                    onClick={startCamera}
                    className="bg-green-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-green-700 transition flex items-center gap-2"
                  >
                    <Camera size={20} />
                    <span>Start Camera</span>
                  </button>
                ) : (
                  <button
                    onClick={stopCamera}
                    className="bg-red-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-red-700 transition flex items-center gap-2"
                  >
                    <StopCircle size={20} />
                    <span>Stop Camera</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative bg-black rounded-lg overflow-hidden">
              <video
                ref={videoRef}
                className="w-full h-auto"
                playsInline
                muted
              />
              <canvas
                ref={canvasRef}
                className="absolute top-0 left-0 w-full h-full"
              />
            </div>

            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">Instructions:</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>1. Click "Start Camera" to begin face detection</li>
                <li>2. Position face clearly in front of camera</li>
                <li>3. System will automatically detect and match faces</li>
                <li>4. Matches will appear on the right with similarity scores</li>
              </ul>
            </div>
          </div>
        </div>

        <div>
          {matches.length > 0 ? (
            <div className="bg-white shadow-md rounded-lg p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="text-red-600" size={24} />
                <h3 className="text-xl font-bold text-red-600">POTENTIAL MATCHES</h3>
              </div>
              <div className="space-y-4">
                {matches.map((match, index) => (
                  <div
                    key={index}
                    className="border-2 border-red-200 rounded-lg p-4 bg-red-50 hover:shadow-lg transition"
                  >
                    <img
                      src={match.person.image_url}
                      alt={match.person.name}
                      className="w-full h-48 object-cover rounded-lg mb-3"
                    />
                    <h4 className="font-bold text-lg text-gray-800">{match.person.name}</h4>
                    <p className="text-sm text-gray-600 mb-1">
                      {match.person.age} years, {match.person.gender}
                    </p>
                    <p className="text-sm text-gray-600 mb-2">
                      Last seen: {match.person.last_seen_location}
                    </p>
                    {match.person.description && (
                      <p className="text-xs text-gray-500 mb-2">{match.person.description}</p>
                    )}
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
                          match.similarity >= 70
                            ? 'bg-red-600 text-white'
                            : match.similarity >= 50
                            ? 'bg-orange-500 text-white'
                            : 'bg-yellow-500 text-white'
                        }`}
                      >
                        {match.similarity.toFixed(1)}% Match
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white shadow-md rounded-lg p-6">
              <h3 className="text-xl font-bold mb-4 text-gray-800">Match Results</h3>
              <p className="text-gray-600 text-center py-8">
                {isActive ? 'Waiting for faces to detect...' : 'Start camera to begin detection'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
