import React from "react";
import { Box, Text, VStack, Button } from "@chakra-ui/react";

const Comment = ({ comments, onAddComment }) => {
  return (
    <Box mt={5} p={5} shadow="md" borderWidth="1px" borderRadius="md" width="100%">
      <Button 
        onClick={onAddComment} 
        colorScheme="blue" 
        mb={4}
      >
        یک کامنت جدید ثبت کنید
      </Button>
      <Text fontSize="xl" mb={4}>کامنت ها</Text>
      <VStack spacing={4} align="stretch">
        {comments.length > 0 ? (
          comments.map((comment, index) => (
            <Box key={index} p={3} shadow="md" borderWidth="1px" borderRadius="md">
              <Text fontWeight="bold">{comment.fullname}</Text>
              <Text fontSize="sm" color="gray.500">{comment.createdAt}</Text>
              <Text mt={2}>{comment.comment}</Text>
            </Box>
          ))
        ) : (
          <Text>هیچ کامنتی ثبت نشده.</Text>
        )}
      </VStack>
    </Box>
  );
};

export default Comment;
