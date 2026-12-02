// src/ProgressBar.js
 import { getKey } from '@neshan-maps-platform/ol/tilecoord';
import { progress } from 'framer-motion';
import React, { useState }  from 'react';
import  { useEffect } from 'react';


const ProgressBar = ({sendProgress}) => {
    const [progress, setProgress] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const maxValue = 5; // Maximum value 
    
 
    const updateProgress = (clientX, target) => {
        const barWidth = target.offsetWidth;
        const offsetX = clientX - target.getBoundingClientRect().left;
        const newProgress = Math.max(0, Math.min(maxValue, maxValue - (offsetX / barWidth) * maxValue));
        setProgress(parseFloat(newProgress.toFixed(1)));
    };
    
    const handleMouseDown = (e) => {
        setIsDragging(true);
        updateProgress(e.clientX, e.currentTarget);
    };
    
    const handleMouseUp = () => {
        setIsDragging(false);  
        sendProgress( progress); 

    };

    const handleMouseMove = (e) => {
        if (isDragging) {
            updateProgress(e.clientX, e.currentTarget); 
        }
    };

    const handleMouseLeave = () => {
        setIsDragging(false);
    };

    return  (
        
        <div

            style={{ 
                height: '30px',
                background: '#e0e0e0',
                borderRadius: '5px',
                position: 'relative',
                cursor: 'pointer',
                   minWidth:"100%" 
            }}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            onMouseMove={handleMouseMove}
            
        >
            <div
                style={{
                    height: '100%',
                    width: `${(progress / maxValue) * 100}%`, // Convert progress to percentage
                    background: '#3b5998',
                    borderRadius: '5px',
                    transition: 'width 0.1s',
                }}
            />
            <span
                style={{
                    position: 'absolute',
                    left: '50%',
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                    color: '#fff',
                }}
            >
                {progress} / {maxValue}
            </span>
        </div>
    );
};

export default ProgressBar  ;
