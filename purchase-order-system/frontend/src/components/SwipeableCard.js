import React, {useState, useRef, useCallback} from 'react';

const SwipeableCard = React.forwardRef(({
  children,
  onSwipeLeft,
  onSwipeStart,
  onSwipeMove,
  onSwipeEnd,
  threshold = 0.5,
  className = "",
  disabled = false
}, ref) => {
    const [isDragging, setIsDragging] = useState(false);
    const [dragDistance, setDragDistance] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);

    const cardRef = useRef(null);
    const startPosRef = useRef({x: 0, y: 0});
    const currentPosRef = useRef({x: 0, y: 0});
    const animationRef = useRef(null);

    const getCardWidth = useCallback(() => {
        return cardRef.current ? cardRef.current.offsetWidth : 300;
    }, []);

    const resetCard = useCallback(() => {
        if (animationRef.current) {
            cancelAnimationFrame(animationRef.current);
        }
        setDragDistance(0);
        setIsDragging(false);
        setIsAnimating(false);

        // Reset refs
        startPosRef.current = {x: 0, y: 0};
        currentPosRef.current = {x: 0, y: 0};
    }, []);


    const animateToPosition = useCallback((targetX, onComplete) => {
        const startX = dragDistance;
        const distance = targetX - startX;
        const duration = 200; // ms
        const startTime = Date.now();

        setIsAnimating(true);

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Easing function (ease-out)
            const eased = 1 - Math.pow(1 - progress, 3);
            const currentX = startX + (distance * eased);

            setDragDistance(currentX);

            if (progress < 1) {
                animationRef.current = requestAnimationFrame(animate);
            } else {
                setIsAnimating(false);
                if (onComplete) onComplete();
            }
        };

        animate();
    }, [dragDistance]);

    const handleStart = useCallback((clientX, clientY) => {
        if (disabled || isAnimating) return;

        startPosRef.current = {x: clientX, y: clientY};
        currentPosRef.current = {x: clientX, y: clientY};
        setIsDragging(true);

        // Call swipe start callback
        if (onSwipeStart) {
            onSwipeStart();
        }
    }, [disabled, isAnimating, onSwipeStart]);

    // Expose reset function through ref
    React.useImperativeHandle(ref, () => ({
        reset: resetCard,
        resetToPosition: (position = 0) => {
            if (position === 0) {
                resetCard();
            } else {
                animateToPosition(position);
            }
        }
    }), [resetCard, animateToPosition]);

    const handleMove = useCallback((clientX, clientY) => {
        if (!isDragging || disabled || isAnimating) return;

        currentPosRef.current = {x: clientX, y: clientY};
        const deltaX = clientX - startPosRef.current.x;
        const deltaY = Math.abs(clientY - startPosRef.current.y);

        // Only allow horizontal swipe if vertical movement is minimal
        if (deltaY < 30) {
            // Only allow left swipe (negative values)
            const newDistance = Math.min(0, deltaX);
            setDragDistance(newDistance);

            // Call swipe move callback when significant movement is detected
            if (Math.abs(deltaX) > 10 && onSwipeMove) {
                onSwipeMove();
            }
        }
    }, [isDragging, disabled, isAnimating, onSwipeMove]);

    const handleEnd = useCallback(() => {
        if (!isDragging || disabled) return;

        const cardWidth = getCardWidth();
        const swipeThreshold = cardWidth * threshold;
        const shouldActivate = Math.abs(dragDistance) > swipeThreshold;

        setIsDragging(false);

        // Call swipe end callback
        if (onSwipeEnd) {
            onSwipeEnd();
        }

        if (shouldActivate) {
            // Animate out completely and trigger action
            animateToPosition(-cardWidth, () => {
                onSwipeLeft && onSwipeLeft();
            });
        } else {
            // Snap back to original position
            animateToPosition(0);
        }
    }, [isDragging, disabled, dragDistance, threshold, getCardWidth, animateToPosition, onSwipeLeft, onSwipeEnd]);

    // Mouse events
    const handleMouseDown = useCallback((e) => {
        e.preventDefault();
        handleStart(e.clientX, e.clientY);
    }, [handleStart]);

    const handleMouseMove = useCallback((e) => {
        handleMove(e.clientX, e.clientY);
    }, [handleMove]);

    const handleMouseUp = useCallback(() => {
        handleEnd();
    }, [handleEnd]);

    // Touch events
    const handleTouchStart = useCallback((e) => {
        const touch = e.touches[0];
        handleStart(touch.clientX, touch.clientY);
    }, [handleStart]);

    const handleTouchMove = useCallback((e) => {
        const touch = e.touches[0];
        handleMove(touch.clientX, touch.clientY);
    }, [handleMove]);

    const handleTouchEnd = useCallback(() => {
        handleEnd();
    }, [handleEnd]);

    // Global event listeners for mouse
    React.useEffect(() => {
        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);

            return () => {
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isDragging, handleMouseMove, handleMouseUp]);

    const cardWidth = getCardWidth();
    const swipeProgress = Math.abs(dragDistance) / (cardWidth * threshold);
    const showDeleteBackground = dragDistance < -10;

    return (
        <div className={`relative overflow-hidden ${className}`} ref={cardRef}>
            {/* Delete background */}
            <div
                className={`absolute inset-0 bg-red-500 flex items-center justify-end pr-6 transition-opacity duration-200 ${
                    showDeleteBackground ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                    transform: `translateX(${Math.min(0, dragDistance + cardWidth)}px)`
                }}
            >
                <div className="text-white flex items-center gap-2">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                    </svg>
                    <span className="font-medium">Delete</span>
                </div>
            </div>

            {/* Card content */}
            <div
                className={`relative bg-white transition-shadow duration-200 ${
                    isDragging ? 'shadow-lg' : ''
                } ${disabled ? 'pointer-events-none opacity-50' : ''}`}
                style={{
                    transform: `translateX(${dragDistance}px)`,
                    transition: isAnimating ? 'transform 0.2s ease-out' : 'none'
                }}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {children}
            </div>

            {/* Swipe indicator */}
            {isDragging && (
                <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2">
                    <div className="bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                        {swipeProgress >= 1 ? 'Release to delete' : 'Swipe left to delete'}
                    </div>
                </div>
            )}
        </div>
    );
});

SwipeableCard.displayName = 'SwipeableCard';

export default SwipeableCard;
