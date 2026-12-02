import React from "react";
import { Box, Text, FormControl, FormLabel, Input, Textarea } from "@chakra-ui/react";

const createComment = ({ onCommentChange }) => {
    return (
        <FormControl isRequired mt={4}>
            <FormLabel>کامنت شما</FormLabel>
            <Textarea
                placeholder="کامنت خودرا در اینجا وارد کنید..."
                onChange={(e) => onCommentChange("comment", e.target.value)}
            />
        </FormControl>
    );
};

export default createComment;
