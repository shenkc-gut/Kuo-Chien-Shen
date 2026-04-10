
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { getRecordValueFromText, getBatchRecordsFromRange, analyzeRecordImage, generateRecordImages, gradeVinylSurface, type UnifiedAnalysisResult } from './services/geminiService';
import { type RecordInfo, type CollectionRecord } from './types';
import { getTranslations, type Language } from './utils/translations';
import { imageDatabase } from './imageDatabase';
import { blueNoteDatabase } from './blueNoteDatabase';
import { CameraIcon } from './components/CameraIcon';
import { AlbumIcon } from './components/AlbumIcon';
import { Spinner } from './components/Spinner';
import { RecordCard } from './components/RecordCard';
import { SearchForm } from './components/SearchForm';
import { Collection } from './components/Collection';
import { LanguageSwitcher } from './components/LanguageSwitcher';


type Screen = 'home' | 'search' | 'loading' | 'result' | 'error' | 'collection';

const App: React.FC = () => {
  const [currentRecord, setCurrentRecord] = useState<RecordInfo | null>(null);
  const [collection, setCollection] = useState<CollectionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>('home');
  const [loadingSurface, setLoadingSurface] = useState(false);
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem('language') as Language) || 'en');
  const [viewingFromCollection, setViewingFromCollection] = useState(false);
  
  // Unified main input for Home screen
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  
  // Secondary inputs for "Add Photo" actions on Result screen (keep distinct for specific edits)
  const editPhotoInputRef = useRef<HTMLInputElement>(null);
  const surfacePhotoInputRef = useRef<HTMLInputElement>(null);

  const t = getTranslations(language);

  useEffect(() => {
    localStorage.setItem('language', language);
  }, [language]);


  useEffect(() => {
    try {
      const saved = localStorage.getItem('blueNoteCollection');
      if (saved) {
        const parsedData = JSON.parse(saved);

        if (Array.isArray(parsedData)) {
            const migratedCollection = parsedData
              .filter(record => record && typeof record === 'object') // Filter out null/primitives
              .map((record, index) => {
                const newRecord = { ...record };
                
                // Add a unique ID if missing from legacy records
                if (newRecord.id === undefined || newRecord.id === null) {
                    newRecord.id = Date.now() + index; 
                }

                // Migrate from old `labelImageUrl` to new structure.
                if (newRecord.hasOwnProperty('labelImageUrl')) {
                    delete newRecord.labelImageUrl;
                }

                // Add language field to legacy records for compatibility
                if (!newRecord.language) {
                    newRecord.language = 'en';
                }

                // Migrate 'Your Scan' from labelImages to userLabelImage (Migration Step)
                if (newRecord.labelImages && Array.isArray(newRecord.labelImages)) {
                    const scanIndex = newRecord.labelImages.findIndex((l: any) => l.description === 'Your Scan');
                    if (scanIndex !== -1) {
                        newRecord.userLabelImage = newRecord.labelImages[scanIndex].url;
                        newRecord.labelImages.splice(scanIndex, 1);
                    }
                }
                
                return newRecord as CollectionRecord;
            });

            setCollection(migratedCollection);
            // Overwrite localStorage with the cleaned-up data to prevent re-migration
            localStorage.setItem('blueNoteCollection', JSON.stringify(migratedCollection));
        } else if (parsedData) {
            console.warn("Corrupted collection data found in localStorage. Clearing it.");
            localStorage.removeItem('blueNoteCollection');
        }
      }
    } catch (e) {
      console.error("Failed to load and migrate collection from localStorage", e);
      // If parsing fails, it's corrupted. Clear it to prevent future crashes.
      localStorage.removeItem('blueNoteCollection');
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('blueNoteCollection', JSON.stringify(collection));
    } catch (e) {
      console.error("Failed to save collection to localStorage", e);
    }
  }, [collection]);
  
  const findImageInDatabase = (catalogNumber: string) => {
    if (!catalogNumber) return {};

    const extractNumber = (str: string) => {
      const match = str.match(/\d+/);
      return match ? match[0] : null;
    };

    const inputNumber = extractNumber(catalogNumber);
    if (!inputNumber) return {};

    // Handle Blue Note Stereo numbering quirks (e.g., 84003 matches 4003, 81577 matches 1577)
    // If input is 5 digits and starts with 8, we also try matching the last 4 digits.
    let searchNumbers = [inputNumber];
    if (inputNumber.length === 5 && inputNumber.startsWith('8')) {
        searchNumbers.push(inputNumber.substring(1));
    }

    // Find the matching key in the imageDatabase by comparing the numeric part.
    // This is more robust against formatting differences (e.g., 'BLP 1577' vs 'Blue Note 1577' vs 'BST 81577').
    const matchingKey = Object.keys(imageDatabase).find(key => {
      const dbNumber = extractNumber(key);
      return dbNumber && searchNumbers.includes(dbNumber);
    });

    return matchingKey ? imageDatabase[matchingKey] : {};
  };

  // Utility to compress image before sending to AI
  // This drastically reduces payload size and prevents timeouts on mobile networks
  const compressForAi = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();
        reader.onload = (e) => { img.src = e.target?.result as string; };
        reader.onerror = reject;

        img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            
            // Updated: 1600px is better for detecting corners in full-frame photos
            const maxDim = 1600; 
            if (width > maxDim || height > maxDim) {
                const scale = maxDim / Math.max(width, height);
                width *= scale;
                height *= scale;
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                reject(new Error('Canvas context unavailable'));
                return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            
            // Compress to JPEG quality 0.8 (slightly better for detail)
            resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        reader.readAsDataURL(file);
    });
  };

  // Helper to center-crop image to square (Fallback)
  const resizeAndCropImage = async (file: File, size: number = 600, asCircle: boolean = false): Promise<string> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();

        reader.onload = (e) => {
            img.src = e.target?.result as string;
        };
        reader.onerror = reject;

        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                reject(new Error('Could not get canvas context'));
                return;
            }

            // Set canvas to square
            canvas.width = size;
            canvas.height = size;

            // Add circle clipping if requested
            if (asCircle) {
                ctx.beginPath();
                ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
                ctx.closePath();
                ctx.clip();
            }

            // Calculate crop
            const minDim = Math.min(img.width, img.height);
            const sx = (img.width - minDim) / 2;
            const sy = (img.height - minDim) / 2;

            // Draw cropped image
            ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

            // Convert to base64. Use PNG for circles to preserve transparency.
            const mimeType = asCircle ? 'image/png' : 'image/jpeg';
            resolve(canvas.toDataURL(mimeType, 0.9));
        };

        reader.readAsDataURL(file);
    });
  };

  const cropImageFromBoundingBox = async (file: File, box: { ymin: number, xmin: number, ymax: number, xmax: number }, size: number = 600, asCircle: boolean = false): Promise<string> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            const reader = new FileReader();

            reader.onload = (e) => { img.src = e.target?.result as string; };
            reader.onerror = reject;

            img.onload = () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                if (!ctx) { reject(new Error('No context')); return; }

                canvas.width = size;
                canvas.height = size;

                let sx = box.xmin * img.width;
                let sy = box.ymin * img.height;
                let sw = (box.xmax - box.xmin) * img.width;
                let sh = (box.ymax - box.ymin) * img.height;

                if (asCircle) {
                    // Make the source crop a perfect square to avoid stretching
                    const cx = sx + sw / 2;
                    const cy = sy + sh / 2;
                    const maxDim = Math.max(sw, sh);
                    
                    sx = cx - maxDim / 2;
                    sy = cy - maxDim / 2;
                    sw = maxDim;
                    sh = maxDim;

                    ctx.beginPath();
                    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
                    ctx.closePath();
                    ctx.clip();
                }

                ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
                
                // Use PNG for circles to support transparency, JPEG for others
                const mimeType = asCircle ? 'image/png' : 'image/jpeg';
                resolve(canvas.toDataURL(mimeType, 0.9));
            };
            reader.readAsDataURL(file);
        });
  };

  // Gaussian elimination solver for Ax=b
  const solveHomography = (srcPts: {x:number, y:number}[], dstPts: {x:number, y:number}[]) => {
    let a: number[][] = [];
    let b: number[] = [];

    for(let i=0; i<4; i++) {
        let x = srcPts[i].x;
        let y = srcPts[i].y;
        let u = dstPts[i].x;
        let v = dstPts[i].y;

        a.push([x, y, 1, 0, 0, 0, -u*x, -u*y]);
        b.push(u);
        
        a.push([0, 0, 0, x, y, 1, -v*x, -v*y]);
        b.push(v);
    }

    const n = 8;
    for (let i=0; i<n; i++) {
        let maxEl = Math.abs(a[i][i]);
        let maxRow = i;
        for (let k=i+1; k<n; k++) {
            if (Math.abs(a[k][i]) > maxEl) {
                maxEl = Math.abs(a[k][i]);
                maxRow = k;
            }
        }

        for (let k=i; k<n; k++) {
            let tmp = a[maxRow][k];
            a[maxRow][k] = a[i][k];
            a[i][k] = tmp;
        }
        let tmp = b[maxRow];
        b[maxRow] = b[i];
        b[i] = tmp;

        for (let k=i+1; k<n; k++) {
            let c = -a[k][i] / a[i][i];
            for(let j=i; j<n; j++) {
                if (i===j) a[k][j] = 0;
                else a[k][j] += c * a[i][j];
            }
            b[k] += c * b[i];
        }
    }

    let x = new Array(n).fill(0);
    for (let i=n-1; i>-1; i--) {
        let sum = 0;
        for (let j=i+1; j<n; j++) {
            sum += a[i][j] * x[j];
        }
        x[i] = (b[i] - sum) / a[i][i];
    }

    return [...x, 1]; // Append h8 = 1
  };

  const sortCornersGeometrically = (corners: {x:number,y:number}[]) => {
      corners.sort((a,b) => a.y - b.y);
      const top = corners.slice(0, 2).sort((a,b) => a.x - b.x);
      const bottom = corners.slice(2, 4).sort((a,b) => a.x - b.x);

      return {
          topLeft: top[0],
          topRight: top[1],
          bottomRight: bottom[1],
          bottomLeft: bottom[0]
      };
  }

  // Warp image using perspective transform (homography) with bilinear interpolation
  const warpPerspective = async (file: File, rawCorners: {topLeft:{x:number,y:number}, topRight:{x:number,y:number}, bottomRight:{x:number,y:number}, bottomLeft:{x:number,y:number}}, size: number = 600, asCircle: boolean = false): Promise<string> => {
     return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();
        reader.onload = (e) => { img.src = e.target?.result as string; };
        reader.onerror = reject;

        img.onload = () => {
            try {
                const points = [
                    rawCorners.topLeft, rawCorners.topRight, 
                    rawCorners.bottomRight, rawCorners.bottomLeft
                ];
                const sorted = sortCornersGeometrically(points);

                const maxSrcSize = 1600; // Increased for better precision
                let srcW = img.width;
                let srcH = img.height;
                let scale = 1;

                if (srcW > maxSrcSize || srcH > maxSrcSize) {
                    scale = Math.min(maxSrcSize / srcW, maxSrcSize / srcH);
                    srcW = Math.floor(srcW * scale);
                    srcH = Math.floor(srcH * scale);
                }

                const srcCanvas = document.createElement('canvas');
                srcCanvas.width = srcW;
                srcCanvas.height = srcH;
                const srcCtx = srcCanvas.getContext('2d');
                if (!srcCtx) throw new Error("No canvas context");
                srcCtx.drawImage(img, 0, 0, srcW, srcH);
                const srcData = srcCtx.getImageData(0, 0, srcW, srcH);

                const srcPts = [
                    { x: sorted.topLeft.x * srcW, y: sorted.topLeft.y * srcH },
                    { x: sorted.topRight.x * srcW, y: sorted.topRight.y * srcH },
                    { x: sorted.bottomRight.x * srcW, y: sorted.bottomRight.y * srcH },
                    { x: sorted.bottomLeft.x * srcW, y: sorted.bottomLeft.y * srcH }
                ];
                
                const dstPts = [
                    { x: 0, y: 0 },
                    { x: size, y: 0 },
                    { x: size, y: size },
                    { x: 0, y: size }
                ];

                const H = solveHomography(dstPts, srcPts);

                const dstCanvas = document.createElement('canvas');
                dstCanvas.width = size;
                dstCanvas.height = size;
                const dstCtx = dstCanvas.getContext('2d');
                if (!dstCtx) throw new Error("No dst context");
                
                const dstImgData = dstCtx.createImageData(size, size);
                const dData = dstImgData.data;
                const sData = srcData.data;

                const cx = size / 2;
                const cy = size / 2;
                const radius = size / 2;

                for (let y = 0; y < size; y++) {
                    for (let x = 0; x < size; x++) {
                        let alpha = 255;
                        if (asCircle) {
                            const dx = x - cx;
                            const dy = y - cy;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist > radius) {
                                continue;
                            }
                            if (dist > radius - 1) {
                                alpha = Math.floor((radius - dist) * 255);
                            }
                        }

                        const den = H[6]*x + H[7]*y + 1;
                        const u = (H[0]*x + H[1]*y + H[2]) / den;
                        const v = (H[3]*x + H[4]*y + H[5]) / den;

                        if (u >= 0 && u < srcW - 1 && v >= 0 && v < srcH - 1) {
                            const x0 = Math.floor(u);
                            const y0 = Math.floor(v);
                            const x1 = x0 + 1;
                            const y1 = y0 + 1;
                            const dx = u - x0;
                            const dy = v - y0;

                            const dstIdx = (y * size + x) * 4;

                            for (let i = 0; i < 3; i++) { // R, G, B
                                const p00 = sData[(y0 * srcW + x0) * 4 + i];
                                const p10 = sData[(y0 * srcW + x1) * 4 + i];
                                const p01 = sData[(y1 * srcW + x0) * 4 + i];
                                const p11 = sData[(y1 * srcW + x1) * 4 + i];

                                const val = (1 - dx) * (1 - dy) * p00 +
                                            dx * (1 - dy) * p10 +
                                            (1 - dx) * dy * p01 +
                                            dx * dy * p11;
                                
                                dData[dstIdx + i] = val;
                            }
                            dData[dstIdx + 3] = alpha; // Alpha
                        }
                    }
                }

                dstCtx.putImageData(dstImgData, 0, 0);
                resolve(dstCanvas.toDataURL(asCircle ? 'image/png' : 'image/jpeg', 0.9));

            } catch (e) {
                reject(e);
            }
        };
        reader.readAsDataURL(file);
     });
  };

  const fetchAndProcessImageUrl = async (url: string, size: number = 600, asCircle: boolean = false): Promise<string> => {
      if (!url) return '';
      return new Promise((resolve) => {
          const img = new Image();
          img.crossOrigin = "Anonymous";
          
          const timeout = setTimeout(() => {
              console.warn("Image fetch timeout, using raw URL:", url);
              resolve(url);
          }, 6000);

          img.onload = () => {
              clearTimeout(timeout);
              try {
                  const canvas = document.createElement('canvas');
                  const ctx = canvas.getContext('2d');
                  if (!ctx) {
                      resolve(url);
                      return;
                  }

                  canvas.width = size;
                  canvas.height = size;

                  if (asCircle) {
                      ctx.beginPath();
                      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
                      ctx.closePath();
                      ctx.clip();
                  }

                  const minDim = Math.min(img.width, img.height);
                  const sx = (img.width - minDim) / 2;
                  const sy = (img.height - minDim) / 2;

                  ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
                  resolve(canvas.toDataURL(asCircle ? 'image/png' : 'image/jpeg', 0.9));
              } catch (e) {
                  console.warn("Canvas processing failed (likely CORS), using raw URL:", url);
                  resolve(url);
              }
          };

          img.onerror = () => {
              clearTimeout(timeout);
              console.warn("Image load error, using raw URL:", url);
              resolve(url);
          };

          img.src = url;
      });
  };

  const [isSearchingWebAssets, setIsSearchingWebAssets] = useState(false);

  const processApiResult = async (
    result: RecordInfo, 
    userCoverImage?: string,
    userLabelImage?: string
  ) => {
      setIsSearchingWebAssets(true);
      const dbImages = findImageInDatabase(result.catalogNumber);
      
      // 1. Process AI-provided web cover URL (unless we have a user cover)
      let processedWebCover: string | undefined = undefined;
      if (result.coverImageUrl && !userCoverImage) {
          try {
              processedWebCover = await fetchAndProcessImageUrl(result.coverImageUrl);
          } catch (e) {
              console.warn("Failed to process web cover URL", e);
              processedWebCover = result.coverImageUrl;
          }
      }

      // 2. Process AI-provided web label URL (unless we have a user label)
      let processedWebLabel: string | undefined = undefined;
      if (result.labelImageUrl && !userLabelImage) {
          try {
              processedWebLabel = await fetchAndProcessImageUrl(result.labelImageUrl, 600, true);
          } catch (e) {
              console.warn("Failed to process web label URL", e);
              processedWebLabel = result.labelImageUrl;
          }
      }

      // 3. AUTOMATIC FILL-IN: If images are STILL missing, try a dedicated search or generation
      const needsCover = !userCoverImage && !processedWebCover && !dbImages.coverImageUrl;
      const needsLabel = !userLabelImage && !processedWebLabel;

      if (needsCover || needsLabel) {
          try {
              // Try a dedicated text search with Google Search tool enabled to find URLs
              const searchResult = await getRecordValueFromText(`${result.artist} ${result.title} ${result.catalogNumber}`, language);
              
              if (needsCover && searchResult.coverImageUrl) {
                  processedWebCover = await fetchAndProcessImageUrl(searchResult.coverImageUrl);
              }
              if (needsLabel && searchResult.labelImageUrl) {
                  processedWebLabel = await fetchAndProcessImageUrl(searchResult.labelImageUrl, 600, true);
              }
          } catch (e) {
              console.warn("Fallback search failed", e);
          }

          // LAST RESORT: If still missing after search, generate them using AI
          if ((needsCover && !processedWebCover) || (needsLabel && !processedWebLabel)) {
              try {
                  const generated = await generateRecordImages(result.artist, result.title, result.catalogNumber);
                  if (needsCover && !processedWebCover && generated.coverUrl) {
                      processedWebCover = generated.coverUrl;
                  }
                  if (needsLabel && !processedWebLabel && generated.labelUrl) {
                      processedWebLabel = generated.labelUrl;
                  }
              } catch (e) {
                  console.warn("Image generation failed", e);
              }
          }
      }

      const fullRecordInfo: RecordInfo = {
        ...result,
        ...dbImages,
        coverImageUrl: userCoverImage || processedWebCover || dbImages.coverImageUrl || result.coverImageUrl,
        userLabelImage: userLabelImage || processedWebLabel || result.labelImageUrl,
      };
      
      setCurrentRecord(fullRecordInfo);
      setIsSearchingWebAssets(false);
      setScreen('result');
  }

  // Helper to compare catalog numbers loosely
  const areCatalogNumbersDifferent = (cat1: string | undefined, cat2: string | undefined): boolean => {
    if (!cat1 || !cat2) return false;
    const num1 = cat1.match(/\d+/)?.[0];
    const num2 = cat2.match(/\d+/)?.[0];
    if (!num1 || !num2) return false;
    return num1 !== num2;
  };
  
  // TRIGGER HELPERS:
  // Safely triggers the hidden file input click by resetting value first
  const triggerFileInput = (ref: React.RefObject<HTMLInputElement>) => {
      if (ref.current) {
          ref.current.value = ''; // Reset value to allow re-selecting the same file
          ref.current.click();
      }
  };

  // UNIFIED SCAN HANDLER
  const handleUnifiedScan = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setScreen('loading');
      setError(null);
      setCurrentRecord(null);

      try {
          // 1. Compress image for AI
          const aiImageBase64 = await compressForAi(file);
          const imagePart = { inlineData: { data: aiImageBase64.split(',')[1], mimeType: 'image/jpeg' } };

          // 2. Call Unified AI Service
          const result: UnifiedAnalysisResult = await analyzeRecordImage(imagePart, language);

          let processedCoverImage: string | undefined = undefined;
          let processedLabelImage: string | undefined = undefined;

          // 3. Process Cover if detected
          if (result.hasCover && result.coverCorners) {
              try {
                  processedCoverImage = await warpPerspective(file, result.coverCorners, 600, false);
              } catch (e) {
                  console.warn("Warp failed, fallback to center crop");
                  processedCoverImage = await resizeAndCropImage(file, 600, false);
              }
          }

          // 4. Process Label if detected
          if (result.hasLabel && result.labelPerspectiveCorners) {
              try {
                  processedLabelImage = await warpPerspective(file, result.labelPerspectiveCorners, 600, true);
              } catch (e) {
                  console.warn("Label warp failed, fallback to center crop");
                  processedLabelImage = await resizeAndCropImage(file, 600, true);
              }
          }

          // Fallback if neither detected but we have an image
          if (!processedCoverImage && !processedLabelImage) {
              processedCoverImage = await resizeAndCropImage(file, 600, false);
          }

          // 5. Remove helper fields
          const { hasCover, coverCorners, hasLabel, labelPerspectiveCorners, ...cleanResult } = result;

          // 6. Finish
          await processApiResult(cleanResult as RecordInfo, processedCoverImage, processedLabelImage);

      } catch (e) {
          console.error(e);
          setError(e instanceof Error ? e.message : 'An unknown error occurred during scanning.');
          setScreen('error');
      }
  }, [language]);


  // New: Handle appending a photo (cover or label) to existing search result AND re-valuating
  const handleAppendPhoto = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      
      setScreen('loading'); 

      try {
        // Compress for AI
        const aiImageBase64 = await compressForAi(file);
        const imagePart = { inlineData: { data: aiImageBase64.split(',')[1], mimeType: 'image/jpeg' } };

        // 1. Get new valuation and corners based on the photo
        const result: UnifiedAnalysisResult = await analyzeRecordImage(imagePart, language);
        
        let finalCoverImage: string | undefined = undefined;
        let finalLabelImage: string | undefined = undefined;

        if (result.hasCover && result.coverCorners) {
            try {
                finalCoverImage = await warpPerspective(file, result.coverCorners, 600, false);
            } catch (e) {
                finalCoverImage = await resizeAndCropImage(file, 600, false);
            }
        }

        if (result.hasLabel && result.labelPerspectiveCorners) {
             try {
                finalLabelImage = await warpPerspective(file, result.labelPerspectiveCorners, 600, true);
            } catch (e) {
                finalLabelImage = await resizeAndCropImage(file, 600, true);
            }
        }
        
        const { hasCover, coverCorners, hasLabel, labelPerspectiveCorners, ...updatedInfo } = result;

        // CHECK FOR MISMATCH (New Album detected)
        if (currentRecord && areCatalogNumbersDifferent(currentRecord.catalogNumber, updatedInfo.catalogNumber)) {
             // Auto-save current record if it's not in collection yet (or if we just want to be safe)
             const alreadySaved = collection.some(r => r.catalogNumber === currentRecord.catalogNumber && r.title === currentRecord.title);
             if (!alreadySaved) {
                  const oldRecordToSave: CollectionRecord = {
                      ...currentRecord,
                      id: Date.now(),
                      dateAdded: new Date().toISOString(),
                      language: language,
                  };
                  setCollection(prev => [oldRecordToSave, ...prev]);
             }
             
             // Create NEW record entirely
             await processApiResult(updatedInfo as RecordInfo, finalCoverImage, finalLabelImage);
             alert(`Detected new album (${updatedInfo.catalogNumber})! Previous record has been saved to your collection.`);
             return;
        }

        // 2. Merge new valuation with existing record
        setCurrentRecord(prev => {
            if (!prev) return null;
            return { 
                ...prev, 
                ...updatedInfo, // Overwrite with new AI data (Value, Notes, etc.)
                coverImageUrl: finalCoverImage || prev.coverImageUrl,
                userLabelImage: finalLabelImage || prev.userLabelImage // Update label if found, else keep old
            };
        });
        setScreen('result');

      } catch (e) {
        console.error(e);
        setScreen('result'); // Go back to result even if fail
        alert("Failed to process photo. Please try again.");
      }
  }, [language, currentRecord, collection]);

  const handleSurfacePhoto = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file || !currentRecord) return;
      
      setLoadingSurface(true);
      setScreen('loading'); 
      // Add a small delay to allow the UI to update before blocking thread
      await new Promise(resolve => setTimeout(resolve, 50));

      try {
        const aiImageBase64 = await compressForAi(file);
        const imagePart = { inlineData: { data: aiImageBase64.split(',')[1], mimeType: 'image/jpeg' } };

        const gradingResult = await gradeVinylSurface(imagePart, currentRecord.value, language);
        
        setCurrentRecord(prev => {
            if (!prev) return null;
            return { 
                ...prev, 
                condition: gradingResult.condition,
                value: gradingResult.adjustedValue,
                gradingNotes: gradingResult.gradingNotes,
                surfaceImageUrl: aiImageBase64
            };
        });
        setLoadingSurface(false);
        setScreen('result');

      } catch (e) {
        console.error(e);
        setLoadingSurface(false);
        setScreen('result');
        alert("Failed to grade surface. Please try again.");
      }
  }, [language, currentRecord]);

  const handleSearch = useCallback(async (query: string) => {
    setScreen('loading');
    setError(null);
    setCurrentRecord(null);
    
    // Check for Range Query (e.g. 1501-1505, BLP 1501-1505)
    // Regex looks for two 4-digit numbers separated by a hyphen, optionally with 'BLP' or spaces
    const rangeMatch = query.match(/(?:blp|blue note)?\s*(\d{4})\s*-\s*(?:blp|blue note)?\s*(\d{4})/i);

    if (rangeMatch) {
        try {
            const start = parseInt(rangeMatch[1], 10);
            const end = parseInt(rangeMatch[2], 10);
            
            // Basic validation
            if (start > end) throw new Error("Invalid range: Start number cannot be greater than end number.");
            if (end - start > 10) throw new Error("Range too large. Please search for a maximum of 10 records at a time to ensure accuracy.");

            const prefilledBatchData = [];
            for (let i = start; i <= end; i++) {
                const key = `BLP ${i}`;
                if (blueNoteDatabase[key]) {
                    prefilledBatchData.push(blueNoteDatabase[key]);
                }
            }

            const batchResults = await getBatchRecordsFromRange(start, end, language, prefilledBatchData);

            if (!batchResults || batchResults.length === 0) {
                throw new Error("No records found for this range.");
            }

            // Process and Add all to collection immediately
            const newRecords: CollectionRecord[] = batchResults.map((result, index) => {
                const images = findImageInDatabase(result.catalogNumber);
                return {
                    ...result,
                    ...images,
                    id: Date.now() + index, // Ensure unique IDs
                    dateAdded: new Date().toISOString(),
                    language: language,
                };
            });

            setCollection(prev => [...newRecords, ...prev]);
            setScreen('collection'); // Jump straight to collection view
            return;

        } catch (e) {
            console.error("Batch search error:", e);
            setError(e instanceof Error ? e.message : 'Batch processing failed.');
            setScreen('error');
            return;
        }
    }

      // Fallback to Standard Single Search
    try {
      // Check if we have prefilled data in our local database
      let prefilledData = undefined;
      const dbKeyMatch = query.match(/(?:blp|blue note)?\s*(\d{4})/i);
      if (dbKeyMatch) {
          const key = `BLP ${dbKeyMatch[1]}`;
          if (blueNoteDatabase[key]) {
              prefilledData = blueNoteDatabase[key];
          }
      }

      const result: any = await getRecordValueFromText(query, language, prefilledData);
      if(result.title === "Record Not Found") {
        throw new Error(`Could not find a record matching "${query}". Please try a different search.`);
      }
      
      // Check if AI found a cover image URL, and try to fetch/process it
      let processedCoverImage: string | undefined = undefined;
      if (result.coverImageUrl) {
          try {
             processedCoverImage = await fetchAndProcessImageUrl(result.coverImageUrl);
          } catch (imgError) {
             console.warn("Failed to process AI-provided cover URL", imgError);
             processedCoverImage = undefined; // Set to undefined to trigger generation
          }
      }

      // NEW: Check if AI found a label image URL, and try to fetch/process it (Circular crop)
      let processedLabelImage: string | undefined = undefined;
      if (result.labelImageUrl) {
          try {
             processedLabelImage = await fetchAndProcessImageUrl(result.labelImageUrl, 600, true);
          } catch (imgError) {
             console.warn("Failed to process AI-provided label URL", imgError);
             processedLabelImage = undefined; // Set to undefined to trigger generation
          }
      }

      await processApiResult(result as RecordInfo, processedCoverImage, processedLabelImage);
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : 'An unknown error occurred. Please try again.');
      setScreen('error');
    }
  }, [language]);


  const handleReset = () => {
    if (viewingFromCollection) {
      setViewingFromCollection(false);
      setCurrentRecord(null);
      setError(null);
      setScreen('collection');
    } else {
      setScreen('home');
      setCurrentRecord(null);
      setError(null);
      if (cameraInputRef.current) {
        cameraInputRef.current.value = "";
      }
      if (uploadInputRef.current) {
        uploadInputRef.current.value = "";
      }
      if (editPhotoInputRef.current) {
        editPhotoInputRef.current.value = "";
      }
    }
  };

  const handleCoverUrlSubmit = useCallback(async (url: string) => {
    setScreen('loading');
    try {
      const processedUrl = await fetchAndProcessImageUrl(url);
      setCurrentRecord(prev => {
        if (!prev) return null;
        return { ...prev, coverImageUrl: processedUrl };
      });
      setScreen('result');
    } catch (e) {
      console.error(e);
      setScreen('result');
      alert("Failed to process image URL. Please make sure it's a valid image link.");
    }
  }, []);

  const handleAddToCollection = () => {
    if (!currentRecord) return;
    const newRecord: CollectionRecord = {
      ...currentRecord,
      id: Date.now(),
      dateAdded: new Date().toISOString(),
      language: language,
    };
    setCollection(prev => [newRecord, ...prev]);
    setScreen('collection');
  }

  const handleRemoveFromCollection = (id: number) => {
    setCollection(prev => prev.filter(record => record.id !== id));
  }

  const handleViewRecordDetails = useCallback(async (record: CollectionRecord) => {
    if (record.language !== language) {
      setScreen('loading');
      setError(null);
      try {
        const updatedInfo: any = await getRecordValueFromText(record.catalogNumber, language);
        const images = findImageInDatabase(record.catalogNumber);
        
        const existingCover = record.coverImageUrl;
        const isUserPhoto = existingCover && existingCover.startsWith('data:');
        
        // If we have a user photo, keep it. Otherwise use new cover URL found by search.
        let newCoverUrl = isUserPhoto ? existingCover : updatedInfo.coverImageUrl;
        
        // Same logic for label. If user scanned one (data:...), keep it. If not, see if search found one.
        const existingLabel = record.userLabelImage;
        const isUserLabel = existingLabel && existingLabel.startsWith('data:');
        let newLabelUrl = isUserLabel ? existingLabel : updatedInfo.labelImageUrl;

        const updatedRecord: CollectionRecord = {
          ...record,
          ...updatedInfo,
          ...images,
          coverImageUrl: newCoverUrl,
          userLabelImage: newLabelUrl,
          language: language,
        };
        
        setCollection(prevCollection => 
          prevCollection.map(r => r.id === record.id ? updatedRecord : r)
        );
        
        setCurrentRecord(updatedRecord);
        setViewingFromCollection(true);
        setScreen('result');
      } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : 'An unknown error occurred while re-fetching record details.');
        setScreen('error');
      }
    } else {
      const dbImages = findImageInDatabase(record.catalogNumber);
      const isUserPhoto = record.coverImageUrl && record.coverImageUrl.startsWith('data:');
      
      setCurrentRecord({ 
          ...record, 
          labelImages: dbImages.labelImages || record.labelImages, // Update db labels
          coverImageUrl: isUserPhoto ? record.coverImageUrl : record.coverImageUrl, // Keep existing unless null
          userLabelImage: record.userLabelImage // Preserve user scan
      });
      setViewingFromCollection(true);
      setScreen('result');
    }
  }, [language]);
  
  const isCurrentRecordInCollection = currentRecord 
    ? collection.some(r => r.catalogNumber === currentRecord.catalogNumber && r.title === currentRecord.title)
    : false;

  const renderScreen = () => {
    switch (screen) {
      case 'loading':
        return (
          <div className="text-center text-white">
            <Spinner />
            <p className="mt-4 text-lg">{loadingSurface ? t.grading : t.appraising}</p>
            <p className="text-sm text-gray-400">{t.mayTakeAMoment}</p>
          </div>
        );
      case 'result':
        return currentRecord && <RecordCard 
          info={currentRecord} 
          onReset={handleReset} 
          onAddToCollection={handleAddToCollection}
          isInCollection={isCurrentRecordInCollection}
          isViewingFromCollection={viewingFromCollection}
          t={t}
          onAddCoverPhoto={() => triggerFileInput(editPhotoInputRef)}
          onAddLabelPhoto={() => triggerFileInput(editPhotoInputRef)}
          onAddSurfacePhoto={() => triggerFileInput(surfacePhotoInputRef)}
          onAddCoverUrl={handleCoverUrlSubmit}
          isSearchingWebAssets={isSearchingWebAssets}
        />;
      case 'error':
        return (
          <div className="text-center text-white bg-gray-800 p-8 rounded-lg shadow-2xl max-w-md">
            <h3 className="text-2xl font-bold text-red-400 mb-4">{t.valuationFailed}</h3>
            <p className="text-gray-300 mb-6">{error}</p>
            <button
              onClick={handleReset}
              className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg transition-colors"
            >
              {t.tryAgain}
            </button>
          </div>
        );
      case 'search':
        return <SearchForm onSearch={handleSearch} onBack={handleReset} t={t} />;
      case 'collection':
        return <Collection 
          records={collection} 
          onRemove={handleRemoveFromCollection} 
          onBack={() => setScreen('home')} 
          onViewDetails={handleViewRecordDetails}
          t={t} 
          language={language}
          setLanguage={setLanguage}
        />;
      case 'home':
      default:
        return (
            <div className="w-full max-w-md mx-auto text-center">
                {/* Camera Input */}
                <input
                    type="file"
                    ref={cameraInputRef}
                    onChange={handleUnifiedScan}
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                />
                {/* Upload Input */}
                <input
                    type="file"
                    ref={uploadInputRef}
                    onChange={handleUnifiedScan}
                    accept="image/*"
                    className="hidden"
                />
                <div className="bg-gray-800/50 p-8 rounded-2xl border-2 border-gray-700">
                    <h2 className="text-3xl font-bold text-white">{t.valueYourVinyl}</h2>
                    <p className="mt-2 mb-8 text-gray-400">
                        {t.getExpertValuation}
                    </p>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => triggerFileInput(cameraInputRef)}
                                className="w-full p-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl transition-all transform hover:scale-105 shadow-lg flex flex-col items-center justify-center gap-2"
                            >
                                <CameraIcon simple />
                                <span className="text-sm">{t.takePhoto}</span>
                            </button>
                            <button
                                onClick={() => triggerFileInput(uploadInputRef)}
                                className="w-full p-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all transform hover:scale-105 shadow-lg flex flex-col items-center justify-center gap-2"
                            >
                                <AlbumIcon />
                                <span className="text-sm">{t.uploadImage}</span>
                            </button>
                        </div>

                        <div className="flex gap-4 pt-2">
                            <button
                                onClick={() => setScreen('search')}
                                className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg transition-colors text-sm"
                            >
                            {t.orSearchManually}
                            </button>
                            <button
                                onClick={() => setScreen('collection')}
                                className="flex-1 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-lg transition-colors text-sm"
                            >
                            {t.myCollection} ({collection.length})
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center font-sans">
        {/* Hidden Inputs for Editing Result Actions */}
        <input type="file" ref={editPhotoInputRef} onChange={handleAppendPhoto} accept="image/*" className="hidden" />
        <input type="file" ref={surfacePhotoInputRef} onChange={handleSurfacePhoto} accept="image/*" className="hidden" />

      <header className="w-full max-w-7xl p-4 sm:p-6 flex items-center justify-between">
        <div className="flex items-center">
            <div className="w-12 h-12 bg-white flex items-center justify-center">
            <div className="w-10 h-10 bg-red-600 rounded-full"></div>
            </div>
            <h1 className="ml-4 text-3xl font-bold tracking-tighter">
                {t.headerTitle}<span className="text-red-500">{t.headerTitleSpan}</span>
            </h1>
        </div>
        <LanguageSwitcher language={language} setLanguage={setLanguage} />
      </header>
      <main className="flex-grow flex items-center justify-center w-full p-4">
        {renderScreen()}
      </main>
    </div>
  );
};

export default App;
