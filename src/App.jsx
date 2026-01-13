import React, { useState, useRef } from 'react'; 

import { Upload, ImageIcon, Download, Sliders, Zap, Sparkles } from 'lucide-react'; 

  

const ImageEnhancer = () => { 

  const [originalImage, setOriginalImage] = useState(null); 

  const [enhancedImage, setEnhancedImage] = useState(null); 

  const [isProcessing, setIsProcessing] = useState(false); 

  const [progress, setProgress] = useState(0); 

  const [settings, setSettings] = useState({ 

    upscaleFactor: 2, 

    denoise: true, 

    sharpen: true, 

    colorCorrection: true, 

    contrastEnhancement: true 

  }); 

  const fileInputRef = useRef(null); 

  const canvasRef = useRef(null); 

  

  const handleImageUpload = (e) => { 

    const file = e.target.files[0]; 

    if (file) { 

      const reader = new FileReader(); 

      reader.onload = (event) => { 

        setOriginalImage(event.target.result); 

        setEnhancedImage(null); 

      }; 

      reader.readAsDataURL(file); 

    } 

  }; 

  


  

  const lanczosUpscale = (imageData, scale) => { 

    const { width, height, data } = imageData; 

    const newWidth = Math.floor(width * scale); 

    const newHeight = Math.floor(height * scale); 

    const newData = new Uint8ClampedArray(newWidth * newHeight * 4); 

  

    const lanczos = (x, a = 3) => { 

      if (x === 0) return 1; 

      if (Math.abs(x) >= a) return 0; 

      const piX = Math.PI * x; 

      return (a * Math.sin(piX) * Math.sin(piX / a)) / (piX * piX); 

    }; 

  

    for (let y = 0; y < newHeight; y++) { 

      for (let x = 0; x < newWidth; x++) { 

        const srcX = x / scale; 

        const srcY = y / scale; 

         

        let r = 0, g = 0, b = 0, a = 0, weightSum = 0; 

         

        for (let ky = -2; ky <= 2; ky++) { 

          for (let kx = -2; kx <= 2; kx++) { 

            const sx = Math.floor(srcX) + kx; 

            const sy = Math.floor(srcY) + ky; 

             

            if (sx >= 0 && sx < width && sy >= 0 && sy < height) { 

              const weight = lanczos(srcX - sx) * lanczos(srcY - sy); 

              const idx = (sy * width + sx) * 4; 

               

              r += data[idx] * weight; 

              g += data[idx + 1] * weight; 

              b += data[idx + 2] * weight; 

              a += data[idx + 3] * weight; 

              weightSum += weight; 

            } 

          } 

        } 

         

        const idx = (y * newWidth + x) * 4; 

        newData[idx] = r / weightSum; 

        newData[idx + 1] = g / weightSum; 

        newData[idx + 2] = b / weightSum; 

        newData[idx + 3] = a / weightSum; 

      } 

       

      if (y % 10 === 0) { 

        setProgress(Math.floor((y / newHeight) * 30)); 

      } 

    } 

  

    return new ImageData(newData, newWidth, newHeight); 

  }; 

  

  const denoise = (imageData) => { 

    const { width, height, data } = imageData; 

    const newData = new Uint8ClampedArray(data); 

    const kernel = [ 

      [1, 2, 1], 

      [2, 4, 2], 

      [1, 2, 1] 

    ]; 

    const kernelSum = 16; 

  

    for (let y = 1; y < height - 1; y++) { 

      for (let x = 1; x < width - 1; x++) { 

        let r = 0, g = 0, b = 0; 

         

        for (let ky = -1; ky <= 1; ky++) { 

          for (let kx = -1; kx <= 1; kx++) { 

            const idx = ((y + ky) * width + (x + kx)) * 4; 

            const weight = kernel[ky + 1][kx + 1]; 

            r += data[idx] * weight; 

            g += data[idx + 1] * weight; 

            b += data[idx + 2] * weight; 

          } 

        } 

         

        const idx = (y * width + x) * 4; 

        newData[idx] = r / kernelSum; 

        newData[idx + 1] = g / kernelSum; 

        newData[idx + 2] = b / kernelSum; 

      } 

    } 

  

    return new ImageData(newData, width, height); 

  }; 

  

  const sharpen = (imageData) => { 

    const { width, height, data } = imageData; 

    const newData = new Uint8ClampedArray(data); 

    const kernel = [ 

      [0, -1, 0], 

      [-1, 5, -1], 

      [0, -1, 0] 

    ]; 

  

    for (let y = 1; y < height - 1; y++) { 

      for (let x = 1; x < width - 1; x++) { 

        let r = 0, g = 0, b = 0; 

         

        for (let ky = -1; ky <= 1; ky++) { 

          for (let kx = -1; kx <= 1; kx++) { 

            const idx = ((y + ky) * width + (x + kx)) * 4; 

            const weight = kernel[ky + 1][kx + 1]; 

            r += data[idx] * weight; 

            g += data[idx + 1] * weight; 

            b += data[idx + 2] * weight; 

          } 

        } 

         

        const idx = (y * width + x) * 4; 

        newData[idx] = Math.max(0, Math.min(255, r)); 

        newData[idx + 1] = Math.max(0, Math.min(255, g)); 

        newData[idx + 2] = Math.max(0, Math.min(255, b)); 

      } 

    } 

  

    return new ImageData(newData, width, height); 

  }; 

  

  const enhanceContrast = (imageData) => { 

    const { width, height, data } = imageData; 

    const newData = new Uint8ClampedArray(data); 

     

    // Calculate histogram 

    const histogram = new Array(256).fill(0); 

    for (let i = 0; i < data.length; i += 4) { 

      const brightness = Math.floor((data[i] + data[i + 1] + data[i + 2]) / 3); 

      histogram[brightness]++; 

    } 

     

    // Calculate cumulative distribution 

    const cdf = new Array(256); 

    cdf[0] = histogram[0]; 

    for (let i = 1; i < 256; i++) { 

      cdf[i] = cdf[i - 1] + histogram[i]; 

    } 

     

    const totalPixels = width * height; 

    const cdfMin = cdf.find(v => v > 0); 

     

    // Apply histogram equalization 

    for (let i = 0; i < data.length; i += 4) { 

      for (let j = 0; j < 3; j++) { 

        const oldValue = data[i + j]; 

        const newValue = Math.round(((cdf[oldValue] - cdfMin) / (totalPixels - cdfMin)) * 255); 

        newData[i + j] = Math.max(0, Math.min(255, newValue)); 

      } 

    } 

  

    return new ImageData(newData, width, height); 

  }; 

  

  const correctColor = (imageData) => { 

    const { width, height, data } = imageData; 

    const newData = new Uint8ClampedArray(data); 

     

    // Calculate average color values 

    let avgR = 0, avgG = 0, avgB = 0; 

    const totalPixels = width * height; 

     

    for (let i = 0; i < data.length; i += 4) { 

      avgR += data[i]; 

      avgG += data[i + 1]; 

      avgB += data[i + 2]; 

    } 

     

    avgR /= totalPixels; 

    avgG /= totalPixels; 

    avgB /= totalPixels; 

     

    const avgGray = (avgR + avgG + avgB) / 3; 

     

    // Apply gray world assumption 

    for (let i = 0; i < data.length; i += 4) { 

      newData[i] = Math.max(0, Math.min(255, data[i] * (avgGray / avgR))); 

      newData[i + 1] = Math.max(0, Math.min(255, data[i + 1] * (avgGray / avgG))); 

      newData[i + 2] = Math.max(0, Math.min(255, data[i + 2] * (avgGray / avgB))); 

      newData[i + 3] = data[i + 3]; 

    } 

  

    return new ImageData(newData, width, height); 

  }; 

  

  const enhanceImage = async () => { 

    if (!originalImage) return; 

  

    setIsProcessing(true); 

    setProgress(0); 

  

    setTimeout(async () => { 

      const img = new Image(); 

      img.onload = () => { 

        const canvas = document.createElement('canvas'); 

        const ctx = canvas.getContext('2d'); 

        canvas.width = img.width; 

        canvas.height = img.height; 

        ctx.drawImage(img, 0, 0); 

         

        let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height); 

         

        // Upscale 

        setProgress(5); 

        imageData = lanczosUpscale(imageData, settings.upscaleFactor); 

         

        // Denoise 

        if (settings.denoise) { 

          setProgress(35); 

          imageData = denoise(imageData); 

        } 

         

        // Color correction 

        if (settings.colorCorrection) { 

          setProgress(50); 

          imageData = correctColor(imageData); 

        } 

         

        // Contrast enhancement 

        if (settings.contrastEnhancement) { 

          setProgress(70); 

          imageData = enhanceContrast(imageData); 

        } 

         

        // Sharpen 

        if (settings.sharpen) { 

          setProgress(85); 

          imageData = sharpen(imageData); 

        } 

         

        // Final output 

        setProgress(95); 

        const finalCanvas = document.createElement('canvas'); 

        const finalCtx = finalCanvas.getContext('2d'); 

        finalCanvas.width = imageData.width; 

        finalCanvas.height = imageData.height; 

        finalCtx.putImageData(imageData, 0, 0); 

         

        setEnhancedImage(finalCanvas.toDataURL()); 

        setProgress(100); 

        setIsProcessing(false); 

      }; 

      img.src = originalImage; 

    }, 100); 

  }; 

  

  const downloadImage = () => { 

    if (!enhancedImage) return; 

    const link = document.createElement('a'); 

    link.href = enhancedImage; 

    link.download = 'enhanced_image.png'; 

    link.click(); 

  }; 

  

  return ( 

    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8"> 

      <div className="max-w-7xl mx-auto"> 

        <div className="text-center mb-8"> 

          <div className="flex items-center justify-center gap-3 mb-4"> 

            <Sparkles className="w-10 h-10 text-purple-400" /> 

            <h1 className="text-4xl font-bold text-white">AI Image Enhancer</h1> 

          </div> 

          <p className="text-purple-200">Advanced upscaling and restoration with Lanczos interpolation</p> 

        </div> 

  

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8"> 

          <div className="lg:col-span-1 bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"> 

            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2"> 

              <Sliders className="w-5 h-5" /> 

              Enhancement Settings 

            </h2> 

             

            <div className="space-y-4"> 

              <div> 

                <label className="block text-sm font-medium text-purple-200 mb-2"> 

                  Upscale Factor: {settings.upscaleFactor}x 

                </label> 

                <input 

                  type="range" 

                  min="1" 

                  max="4" 

                  step="0.5" 

                  value={settings.upscaleFactor} 

                  onChange={(e) => setSettings({...settings, upscaleFactor: parseFloat(e.target.value)})} 

                  className="w-full" 

                /> 

              </div> 

  

              <div className="space-y-2"> 

                {[ 

                  { key: 'denoise', label: 'Noise Reduction' }, 

                  { key: 'sharpen', label: 'Sharpening' }, 

                  { key: 'colorCorrection', label: 'Color Correction' }, 

                  { key: 'contrastEnhancement', label: 'Contrast Enhancement' } 

                ].map(({ key, label }) => ( 

                  <label key={key} className="flex items-center gap-3 text-white cursor-pointer"> 

                    <input 

                      type="checkbox" 

                      checked={settings[key]} 

                      onChange={(e) => setSettings({...settings, [key]: e.target.checked})} 

                      className="w-4 h-4 rounded" 

                    /> 

                    <span>{label}</span> 

                  </label> 

                ))} 

              </div> 

  

              <button 

                onClick={() => fileInputRef.current?.click()} 

                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2" 

              > 

                <Upload className="w-5 h-5" /> 

                Upload Image 

              </button> 

              <input 

                ref={fileInputRef} 

                type="file" 

                accept="image/*" 

                onChange={handleImageUpload} 

                className="hidden" 

              /> 

  

              <button 

                onClick={enhanceImage} 

                disabled={!originalImage || isProcessing} 

                className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 disabled:from-gray-600 disabled:to-gray-700 text-white font-semibold py-3 rounded-lg transition-all flex items-center justify-center gap-2" 

              > 

                <Zap className="w-5 h-5" /> 

                {isProcessing ? 'Processing...' : 'Enhance Image'} 

              </button> 

  

              {isProcessing && ( 

                <div className="space-y-2"> 

                  <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden"> 

                    <div 

                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-300" 

                      style={{ width: `${progress}%` }} 

                    /> 

                  </div> 

                  <p className="text-center text-sm text-purple-200">{progress}%</p> 

                </div> 

              )} 

  

              {enhancedImage && ( 

                <button 

                  onClick={downloadImage} 

                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 rounded-lg transition-colors flex items-center justify-center gap-2" 

                > 

                  <Download className="w-5 h-5" /> 

                  Download Enhanced 

                </button> 

              )} 

            </div> 

          </div> 

  

          <div className="lg:col-span-2 space-y-6"> 

            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"> 

              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"> 

                <ImageIcon className="w-5 h-5" /> 

                Original Image 

              </h3> 

              <div className="bg-black/30 rounded-lg min-h-[300px] flex items-center justify-center overflow-hidden"> 

                {originalImage ? ( 

                  <img src={originalImage} alt="Original" className="max-w-full max-h-[400px] object-contain" /> 

                ) : ( 

                  <div className="text-center text-purple-300"> 

                    <Upload className="w-16 h-16 mx-auto mb-4 opacity-50" /> 

                    <p>Upload an image to begin</p> 

                  </div> 

                )} 

              </div> 

            </div> 

  

            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"> 

              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2"> 

                <Sparkles className="w-5 h-5" /> 

                Enhanced Image 

              </h3> 

              <div className="bg-black/30 rounded-lg min-h-[300px] flex items-center justify-center overflow-hidden"> 

                {enhancedImage ? ( 

                  <img src={enhancedImage} alt="Enhanced" className="max-w-full max-h-[400px] object-contain" /> 

                ) : ( 

                  <div className="text-center text-purple-300"> 

                    <Sparkles className="w-16 h-16 mx-auto mb-4 opacity-50" /> 

                    <p>Enhanced image will appear here</p> 

                  </div> 

                )} 

              </div> 

            </div> 

          </div> 

        </div> 

  

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20"> 

          <h3 className="text-lg font-semibold text-white mb-3">Enhancement Techniques</h3> 

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-purple-200"> 

            <div> 

              <strong className="text-white">Lanczos Upscaling:</strong> High-quality interpolation for resolution enhancement 

            </div> 

            <div> 

              <strong className="text-white">Gaussian Denoising:</strong> Reduces noise while preserving edges 

            </div> 

            <div> 

              <strong className="text-white">Unsharp Masking:</strong> Enhances edge definition and detail 

            </div> 

            <div> 

              <strong className="text-white">Histogram Equalization:</strong> Improves contrast and dynamic range 

            </div> 

          </div> 

        </div> 

      </div> 

      <canvas ref={canvasRef} style={{ display: 'none' }} /> 

    </div> 

  ); 

}; 

  

export default ImageEnhancer; 