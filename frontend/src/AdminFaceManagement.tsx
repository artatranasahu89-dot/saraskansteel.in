import { useEffect, useRef, useState } from "react";
import axios from "axios";
import * as faceapi from "face-api.js";
import AdminLayout from "./AdminLayout";

const API = "https://saraskansteel-in.onrender.com";
const FACE_MODEL_URL =
  "https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@master/weights";

function AdminFaceManagement() {
  const [faces, setFaces] = useState<any[]>([]);
  const [faceName, setFaceName] = useState("");
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [modelsError, setModelsError] = useState("");
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const token = localStorage.getItem("token");
  const headers = { Authorization: "Bearer " + token };

  const loadFaces = async () => {
    try {
      const res = await axios.get(`${API}/api/auth/admin-faces`, { headers });
      setFaces(res.data.data || []);
    } catch (error: any) {
      setMessage(error?.response?.data?.message || "Could not load registered faces. Please sign in again.");
    }
  };

  const startCamera = async () => {
    setCameraError("");
    setMessage("");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access is unavailable. Open the website in Chrome using HTTPS.");
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Camera preview is not ready. Please try again.");
      video.srcObject = stream;
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error("Could not start camera preview."));
        window.setTimeout(() => reject(new Error("Camera is taking too long to start. Please try again.")), 10000);
      });
      await video.play();
      setCameraOn(true);
    } catch (error: any) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraOn(false);
      setCameraError(error?.message || "Camera permission denied or camera not found.");
    }
  };

  const registerFace = async () => {
    if (working) return;
    setMessage("");
    if (!modelsLoaded) {
      setMessage(modelsError || "Face detection models are still loading. Please wait and try again.");
      return;
    }
    if (faces.length >= 3) {
      setMessage("Maximum of 3 admin faces reached. Delete one before adding another.");
      return;
    }
    const video = videoRef.current;
    if (!cameraOn || !video || !video.srcObject || video.readyState < 2 || !video.videoWidth) {
      setMessage("Please tap Start Camera and wait until your live camera preview appears.");
      return;
    }

    setWorking(true);
    try {
      const detection = await faceapi
        .detectSingleFace(
          video,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.25 })
        )
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        setMessage("No face detected. Face the camera directly, move into good lighting, remove anything covering your face, and try again.");
        return;
      }

      const faceEncoding = Array.from(detection.descriptor);
      const res = await axios.post(
        `${API}/api/auth/admin-face-register`,
        { faceName: faceName.trim() || "Admin Face", faceEncoding },
        { headers, timeout: 20000 }
      );
      setMessage(res.data?.message || "Face registered successfully.");
      setFaceName("");
      await loadFaces();
    } catch (error: any) {
      setMessage(
        error?.response?.data?.message ||
        (error?.code === "ECONNABORTED" ? "The server took too long to respond. Please try again." : error?.message) ||
        "Face registration failed. Please try again."
      );
    } finally {
      setWorking(false);
    }
  };

  const deleteFace = async (id: string) => {
    if (!window.confirm("Delete this registered face?")) return;
    setWorking(true);
    setMessage("");
    try {
      await axios.delete(`${API}/api/auth/admin-face/${id}`, { headers });
      setMessage("Registered face deleted.");
      await loadFaces();
    } catch (error: any) {
      setMessage(error?.response?.data?.message || "Could not delete this face.");
    } finally {
      setWorking(false);
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(FACE_MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(FACE_MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(FACE_MODEL_URL),
        ]);
        if (active) {
          setModelsLoaded(true);
          setModelsError("");
        }
      } catch (error: any) {
        if (active) {
          setModelsError("Face detection files could not load. Check your internet connection, then refresh this page.");
          setMessage(error?.message || "Could not load face detection files.");
        }
      }
    };
    load();
    loadFaces();
    return () => {
      active = false;
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <AdminLayout>
      <style>{`
        .page { min-height:100vh; background:#f3f4f6; padding:24px; color:#111827; }
        .header { background:linear-gradient(135deg,#111827,#1f2937); color:white; border-radius:22px; padding:24px; margin-bottom:20px; }
        .grid { display:grid; grid-template-columns:minmax(0,1fr) 420px; gap:20px; }
        .card { background:white; border-radius:20px; padding:18px; box-shadow:0 6px 18px rgba(0,0,0,.08); min-width:0; }
        video { width:100%; height:360px; object-fit:cover; background:#111827; border-radius:18px; margin-bottom:14px; }
        .input { box-sizing:border-box; width:100%; padding:13px; border-radius:12px; border:1px solid #d1d5db; margin-bottom:12px; }
        .btn { border:0; border-radius:12px; padding:12px 14px; background:#111827; color:white; font-weight:900; cursor:pointer; width:100%; margin-bottom:10px; }
        .btn:disabled { opacity:.55; cursor:not-allowed; }
        .green { background:#16a34a; } .red { background:#dc2626; } .blue { background:#2563eb; }
        .face-item { border:1px solid #e5e7eb; border-radius:14px; padding:14px; margin-bottom:10px; background:#f9fafb; }
        .status { display:inline-block; padding:6px 10px; border-radius:999px; background:#dcfce7; color:#166534; font-weight:900; font-size:13px; margin-bottom:12px; }
        .notice { padding:12px 14px; border-radius:12px; background:#eff6ff; color:#1e40af; margin:12px 0; overflow-wrap:anywhere; }
        @media(max-width:900px) { .grid { grid-template-columns:1fr; } .page { padding:12px; } video { height:280px; } }
      `}</style>
      <div className="page">
        <div className="header">
          <h1 style={{ margin:0 }}>🔐 Admin Face Management</h1>
          <p style={{ margin:"6px 0 0" }}>Register up to 3 trusted faces for secure admin login.</p>
        </div>
        <div className="grid">
          <div className="card">
            <h2>{faces.length >= 3 ? "Face Limit Reached" : "Register New Face"}</h2>
            <div className="status">{modelsLoaded ? "Face detection ready" : modelsError ? "Face detection unavailable" : "Loading face detection..."}</div>
            <video ref={videoRef} autoPlay playsInline muted />
            <input className="input" placeholder="Face name e.g. Owner" value={faceName} onChange={(e) => setFaceName(e.target.value)} />
            <button className="btn blue" onClick={startCamera} disabled={working}>{cameraOn ? "Restart Camera" : "Start Camera"}</button>
            <button className="btn green" onClick={registerFace} disabled={working || !modelsLoaded || !cameraOn || faces.length >= 3}>
              {working ? "Please wait..." : "Register Face"}
            </button>
            {cameraError && <div className="notice">{cameraError}</div>}
            {message && <div className="notice" role="status">{message}</div>}
            <p style={{ color:"#6b7280" }}>Registered faces: <b>{faces.length}/3</b></p>
          </div>
          <div className="card">
            <h2>Registered Faces</h2>
            {faces.map((f) => (
              <div className="face-item" key={f.id}>
                <h3 style={{ margin:"0 0 6px" }}>{f.faceName}</h3>
                <small>Added: {new Date(f.createdAt).toLocaleDateString()}</small>
                <button className="btn red" style={{ marginTop:12 }} onClick={() => deleteFace(f.id)} disabled={working}>Delete Face</button>
              </div>
            ))}
            {faces.length === 0 && <p>No admin faces registered yet.</p>}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default AdminFaceManagement;
