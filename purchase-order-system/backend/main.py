import os

from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, Date, asc
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from pydantic import BaseModel
from datetime import date
from typing import List, Optional

# Database setup
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@db:5432/purchase_orders")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Database model
class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id = Column(Integer, primary_key=True, index=True)
    item_name = Column(String, nullable=False, index=True)
    order_date = Column(Date, nullable=False, index=True)
    delivery_date = Column(Date, nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    unit_price = Column(Float, nullable=False)
    total_price = Column(Float, nullable=False, index=True)

# Pydantic models
class PurchaseOrderBase(BaseModel):
    item_name: str
    order_date: date
    delivery_date: date
    quantity: int
    unit_price: float

class PurchaseOrderCreate(PurchaseOrderBase):
    pass

class PurchaseOrderResponse(PurchaseOrderBase):
    id: int
    total_price: float

    class Config:
        from_attributes = True

class PaginatedResponse(BaseModel):
    data: List[PurchaseOrderResponse]
    next_cursor: Optional[int] = None
    has_next: bool = False
    total_count: Optional[int] = None

# Create tables
Base.metadata.create_all(bind=engine)

# FastAPI app
app = FastAPI(title="Purchase Order API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# API endpoints
@app.get("/")
def read_root():
    return {"message": "Purchase Order API"}

@app.get("/api/purchase-orders", response_model=PaginatedResponse)
def get_purchase_orders(
    cursor: Optional[int] = Query(None, description="Cursor for pagination"),
    limit: int = Query(50, ge=1, le=1000, description="Number of items per page"),
    include_total: bool = Query(False, description="Include total count (slower)"),
    search: Optional[str] = Query(None, description="Search term for filtering orders"),
    db: Session = Depends(get_db)
):
    """
    Get purchase orders with cursor-based pagination for high performance.

    Args:
        cursor: ID of the last item from the previous page (optional for first page)
        limit: Maximum number of items to return (1-1000, default 50)
        include_total: Whether to include total count (impacts performance)

    Returns:
        PaginatedResponse with data, next_cursor, and has_next
    """
    query = db.query(PurchaseOrder)

    # Apply search filtering if search term is provided
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            PurchaseOrder.item_name.ilike(search_term)
        )

    # Apply cursor-based filtering if cursor is provided
    if cursor is not None:
        query = query.filter(PurchaseOrder.id > cursor)

    # Order by ID for consistent pagination
    query = query.order_by(asc(PurchaseOrder.id))

    # Fetch limit + 1 to determine if there are more pages
    orders = query.limit(limit + 1).all()

    # Determine pagination info
    has_next = len(orders) > limit
    if has_next:
        orders = orders[:-1]  # Remove the extra item
        next_cursor = orders[-1].id if orders else None
    else:
        next_cursor = None

    # Get total count if requested (expensive operation)
    total_count = None
    if include_total:
        count_query = db.query(PurchaseOrder)
        if search:
            search_term = f"%{search}%"
            count_query = count_query.filter(
                PurchaseOrder.item_name.ilike(search_term)
            )
        total_count = count_query.count()

    return PaginatedResponse(
        data=[PurchaseOrderResponse.model_validate(order) for order in orders],
        next_cursor=next_cursor,
        has_next=has_next,
        total_count=total_count
    )

# Keep the old endpoint for backward compatibility
@app.get("/api/purchase-orders/all", response_model=List[PurchaseOrderResponse])
def get_all_purchase_orders(db: Session = Depends(get_db)):
    """Legacy endpoint - returns all orders (not recommended for large datasets)"""
    orders = db.query(PurchaseOrder).all()
    return orders

@app.get("/api/purchase-orders/{order_id}", response_model=PurchaseOrderResponse)
def get_purchase_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return order

@app.post("/api/purchase-orders", response_model=PurchaseOrderResponse, status_code=201)
def create_purchase_order(order: PurchaseOrderCreate, db: Session = Depends(get_db)):
    total_price = order.quantity * order.unit_price
    db_order = PurchaseOrder(
        **order.model_dump(),
        total_price=total_price
    )
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    return db_order

@app.delete("/api/purchase-orders/{order_id}", status_code=204)
def delete_purchase_order(order_id: int, db: Session = Depends(get_db)):
    order = db.query(PurchaseOrder).filter(PurchaseOrder.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    db.delete(order)
    db.commit()
    return None
