import React from 'react';
import { motion } from 'framer-motion';

const Card = ({ children, className = "", delay = 0, hover = true, ...props }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay }}
            whileHover={hover ? { y: -8, boxShadow: "0 20px 40px -15px rgba(0,0,0,0.1)" } : {}}
            className={`bg-white rounded-[24px] border border-slate-100 overflow-hidden transition-all duration-300 ${className}`}
            {...props}
        >
            {children}
        </motion.div>
    );
};

const CardHeader = ({ children, className = "" }) => (
    <div className={`p-6 ${className}`}>{children}</div>
);

const CardBody = ({ children, className = "" }) => (
    <div className={`p-6 pt-0 ${className}`}>{children}</div>
);

const CardFooter = ({ children, className = "" }) => (
    <div className={`p-6 mt-auto border-t border-slate-50 ${className}`}>{children}</div>
);

export { Card, CardHeader, CardBody, CardFooter };
