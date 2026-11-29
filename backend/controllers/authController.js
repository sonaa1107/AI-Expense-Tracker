import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import defaultCategories from '../utils/defaultCategories.js';

const signToken=(userId)=>{
    return jwt.sign({userId},process.env.JWT_SECRET,{expiresIn:'7d'});
}

const register=async(req,res)=>{
    const {email,name,password,currency='USD'}=req.body;
    if(!email || !name || !password){
        return res.status(400).json({message:'Email, name, and password are required.'});
    }
    if(password.length<6){
        return res.status(400).json({message:'Password must be at least 6 characters long.'});
    }
    const client=await pool.connect();
    try{
        const existng=await client.query('select id from users where email=$1',[email]);
        if(existng.rows.length>0){
            return res.status(400).json({message:'Email already registered.'});
        }

        await client.query('begin');
        const password_hash=await bcrypt.hash(password,10);
        const userResult =await client.query(
            'insert into users(email,name,password_hash,currency) values($1,$2,$3,$4)returning id,email,name,currency,created_at',
            [email,name,password_hash,currency]
        );
        const user=userResult.rows[0];
        for(const category of defaultCategories){
            await client.query(
                'insert into categories(user_id,name,type,icon,color,is_default) values($1,$2,$3,$4,$5,true)',
                [user.id,category.name,category.type,category.icon,category.color]
            );
        }
        await client.query('commit');

        const token=signToken(user.id);
        res.status(201).json({user,token});
    }
    catch(err){
        await client.query('rollback');
        console.error('Error during registration:',err);
        res.status(500).json({message:'Internal server error.'});
    }
    finally{
        client.release();
    }
};

const login=async(req,res)=>{
    const {email,password}=req.body;
    if(!email || !password){
        return res.status(400).json({message:'Email and password are required.'});
    }
    const client=await pool.connect();
    try{
        const userResult=await client.query('select id,email,name,password_hash,currency,created_at from users where email=$1',[email]);
        if(userResult.rows.length===0){
            return res.status(401).json({message:'Invalid email or password.'});
        }
        const user=userResult.rows[0];
        const isMatch=await bcrypt.compare(password,user.password_hash);
        if(!isMatch){
            return res.status(401).json({message:'Invalid email or password.'});
        }
        const token=signToken(user.id);
        res.json({user,token});
    }
    catch(err){
        console.error('Error during login:',err);
        res.status(500).json({message:'Internal server error.'});
    }
    finally{
        client.release();
    }
}

const getMe=async(req,res)=>{
    try{
        const result=await pool.query('select id,email,name,currency,created_at from users where id=$1',[req.userId]);
        if(result.rows.length===0){
            return res.status(404).json({message:'User not found.'});
        }
        res.json({user:result.rows[0]});
    }
    catch(err){
        console.error('Error fetching user:',err);
        res.status(500).json({message:'Internal server error.'});
    }
}

export {register,login,getMe};